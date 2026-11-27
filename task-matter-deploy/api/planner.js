// Task Matter planner — the signed-in person's planner state and check-in log (the planner itself is served at /planner).
// GET returns { state, prefs, checkins } (latest 120); GET ?export=1 returns every row for a JSON download.
// DELETE ?scope=texts clears typed sentences (check-ins and saved state) and turns text saving off; ?scope=all deletes every planner row.
// POST takes any of { state, prefs, checkin, task, tasks, deleteTask }:
//   state    the App's resumable state (stage, day, weights, verdicts, current check-in…), one row per person
//   prefs    { keepText }: whether typed check-in sentences may be stored; turning it off also clears stored sentences
//   checkin  one finished check-in: items asked, answers, a-f indices, text-derived indices, cues, risk; texts only with keepText
//   task(s)  tasks saved on /tasks (name, axis, minutes, shape values, palette colour, five felt values); the planner's pile uses them
//   prefs merge key by key: keepText from the planner, kit and pal (icon style) from /tasks
// Every query is scoped to the Clerk user id. Reachable from this site (/planner) and from the planner's own domain.
import { sql, ensureSchema, userIdFrom, sameOrigin, fail, demoCors, DEMO_ORIGINS } from './_lib/store.js';

const MAX_STATE = 80000, MAX_DATA = 20000, MAX_LIST = 120, MAX_TEXTS = 20, MAX_TEXT = 600;
const size = v => JSON.stringify(v).length;
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const TEXT_KEYS = ['notes', 'typed', 'gridNote'];
const MAX_EXPORT = 5000, MAX_TASKS = 500;
const SHAPE_IDS = ['capsule','arch','ring','coil','knot','link','peanut','cluster','ribbed','box','gem','cone','stack','twistbar','sparkle','burst','flower','frame','honeycomb'];
const KIT_IDS = ['flock', 'gloss', 'ceramic', 'matte'], PAL_IDS = ['vivid', 'pastel'];
const unit = v => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
const step = (v, hi) => Number.isInteger(v) ? Math.max(0, Math.min(hi, v)) : 0;
const HEX = /^#[0-9a-fA-F]{6}$/;
const SURFS = ['plastic', 'flock', 'pearl', 'cobalt', 'chrome', 'obsidian', 'ceramic', 'glass', 'frost', 'jelly', 'velvet', 'fur', 'moss', 'thorn'];
/* A shape brought over from the lab (/tasks 랩에서 만든 모양): the record's final values, kept so the app draws it exactly.
   Four flat groups of numbers / short tokens / booleans; anything else is dropped. */
const LAB_KEY = /^[a-z][A-Za-z0-9]{0,23}$/, LAB_TOK = /^[#A-Za-z0-9_-]{0,24}$/;
function cleanGroup(g, strings) {
  if (!isObj(g)) return {}; const o = {};
  for (const [k, v] of Object.entries(g).slice(0, 48)) {
    if (!LAB_KEY.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) o[k] = Math.max(-4, Math.min(4, Math.round(v * 1e4) / 1e4));
    else if (typeof v === 'boolean') o[k] = v;
    else if (v === null) o[k] = null;
    else if (strings && typeof v === 'string' && LAB_TOK.test(v)) o[k] = v;
  }
  return o;
}
function cleanLab(l) {
  if (!isObj(l) || !isObj(l.geo) || typeof l.geo.prim !== 'string' || !/^[a-z]{2,16}$/.test(l.geo.prim)) return null;
  return { mood: cleanGroup(l.mood, false), axes: cleanGroup(l.axes, false), geo: cleanGroup(l.geo, true), appearance: cleanGroup(l.appearance, true) };
}
const vaStep = v => Number.isInteger(v) && v >= 0 && v <= 4 ? v : null;
function cleanTask(t) {
  if (!isObj(t) || typeof t.id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(t.id) || typeof t.name !== 'string' || !t.name.trim()) return null;
  if (typeof t.axis !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,30}$/.test(t.axis) || !SHAPE_IDS.includes(t.shape)) return null;
  const m = isObj(t.mind) ? t.mind : {};
  return { id: t.id, at: Number.isFinite(t.at) ? Math.floor(t.at) : Date.now(), data: {
    name: t.name.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80), axis: t.axis, mins: Number.isInteger(t.mins) ? Math.max(1, Math.min(600, t.mins)) : 25,
    shape: t.shape, pa: unit(t.pa), pb: unit(t.pb), bend: unit(t.bend), taper: unit(t.taper), ratio: Number.isFinite(t.ratio) ? unit(t.ratio) : .5, col: step(t.col, 9),
    mind: { w: step(m.w, 4), a: step(m.a, 4), t: step(m.t, 4), u: step(m.u, 4), o: step(m.o, 4) },
    fix: { bend: Number.isFinite(t.fix?.bend) ? Math.max(-1, Math.min(1, t.fix.bend)) : 0 },
    // what happened to it in the planner: Done → done, Discarded → dropped (both leave the pile), starts = times put in the box
    status: ['done', 'dropped'].includes(t.status) ? t.status : 'open', doneAt: Number.isFinite(t.doneAt) ? Math.floor(t.doneAt) : null,
    // 형태 만들기 controls: deformation kept apart, 면 깎기, 비침/거칠기 over the kit default, two-colour gradient, 속
    ...(Number.isFinite(t.twist) ? { twist: unit(t.twist) } : {}), tflip: t.tflip === true, facet: unit(t.facet), trans: unit(t.trans),
    rough: Number.isFinite(t.rough) ? unit(t.rough) : null, core: ['ember', 'grains', 'thread'].includes(t.core) ? t.core : 'none',
    // 겉 (one of the lab's surfaces over the kit default), its growth (털/이끼/가시 length) and the view angle set by dragging
    surf: SURFS.includes(t.surf) ? t.surf : 'none', grow: Number.isFinite(t.grow) ? unit(t.grow) : .5,
    ...(Number.isFinite(t.yaw) ? { yaw: Math.max(-Math.PI, Math.min(Math.PI, t.yaw)) } : {}), ...(Number.isFinite(t.pitch) ? { pitch: Math.max(-.6, Math.min(.9, t.pitch)) } : {}), ...(Number.isFinite(t.roll) ? { roll: Math.max(-.8, Math.min(.8, t.roll)) } : {}),
    ...(HEX.test(t.hex || '') ? { hex: t.hex.toLowerCase() } : {}), ...(HEX.test(t.hex2 || '') ? { hex2: t.hex2.toLowerCase() } : {}),
    starts: Number.isInteger(t.starts) ? Math.max(0, Math.min(9999, t.starts)) : 0, last: ['Done', 'Doing', 'Discarded'].includes(t.last) ? t.last : null,
    // 랩에서 가져온 모양 (its values + the lab record it came from) and the task's own 쾌/불쾌·각성 (0-4, asked in 형태 만들기 only)
    ...(cleanLab(t.lab) ? { lab: cleanLab(t.lab) } : {}), ...(typeof t.from === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(t.from) ? { from: t.from } : {}),
    ...(isObj(t.va) && (vaStep(t.va.v) !== null || vaStep(t.va.a) !== null) ? { va: { v: vaStep(t.va.v), a: vaStep(t.va.a) } } : {}) } };
}
function cleanPrefs(p) {
  if (!isObj(p)) return null; const o = {};
  if ('keepText' in p) o.keepText = p.keepText === true;
  if (KIT_IDS.includes(p.kit)) o.kit = p.kit;
  if (PAL_IDS.includes(p.pal)) o.pal = p.pal;
  return Object.keys(o).length ? o : null;
}

let ready = null;
function plannerSchema() {
  return (ready ||= (async () => {
    await ensureSchema();
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS tm_planner (
      user_id text PRIMARY KEY, state jsonb, prefs jsonb, updated_at timestamptz NOT NULL DEFAULT now())`;
    await q`CREATE TABLE IF NOT EXISTS tm_checkins (
      user_id text NOT NULL, id text NOT NULL, at bigint NOT NULL, day int, slot text, data jsonb NOT NULL, texts jsonb,
      updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, id))`;
    await q`CREATE INDEX IF NOT EXISTS tm_checkins_user_at ON tm_checkins (user_id, at DESC)`;
    await q`CREATE TABLE IF NOT EXISTS tm_tasks (
      user_id text NOT NULL, id text NOT NULL, at bigint NOT NULL, data jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, id))`;
  })().catch(e => { ready = null; throw e; }));
}

function cleanCheckin(c, keepText) {
  if (!isObj(c) || typeof c.id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(c.id) || !isObj(c.data) || size(c.data) > MAX_DATA) return null;
  const texts = keepText && Array.isArray(c.texts)
    ? c.texts.filter(t => typeof t === 'string').slice(0, MAX_TEXTS).map(t => t.replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').slice(0, MAX_TEXT)) : null;
  return {
    id: c.id, at: Number.isFinite(c.at) ? Math.floor(c.at) : Date.now(),
    day: Number.isInteger(c.day) ? Math.max(0, Math.min(100000, c.day)) : null,
    slot: c.slot === 'am' || c.slot === 'pm' ? c.slot : null,
    data: c.data, texts: texts && texts.length ? texts : null,
  };
}

export default async function handler(req, res) {
  if (demoCors(req, res, 'GET, POST, DELETE')) return res.status(204).end();
  res.setHeader('Cache-Control', 'no-store');
  const origin = req.headers.origin;
  if (!sameOrigin(req) && !(origin && DEMO_ORIGINS.includes(origin))) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' });
  try {
    const user = await userIdFrom(req);
    await plannerSchema();
    const q = sql();
    if (req.method === 'GET' && req.query?.export) {
      const [row] = await q`SELECT state, prefs, updated_at FROM tm_planner WHERE user_id = ${user}`;
      const checkins = await q`SELECT id, at, day, slot, data, texts, updated_at FROM tm_checkins WHERE user_id = ${user} ORDER BY at ASC LIMIT ${MAX_EXPORT}`;
      const tasks = await q`SELECT id, at, data, updated_at FROM tm_tasks WHERE user_id = ${user} ORDER BY at ASC LIMIT ${MAX_TASKS}`;
      return res.status(200).json({ kind: 'task-matter-planner', exportedAt: new Date().toISOString(), state: row?.state || null,
        prefs: row?.prefs || { keepText: false }, stateUpdatedAt: row?.updated_at || null, checkins: checkins.map(c => ({ ...c, at: Number(c.at) })),
        tasks: tasks.map(t => ({ ...t.data, id: t.id, at: Number(t.at), updated_at: t.updated_at })) });
    }
    if (req.method === 'DELETE') {
      const scope = req.query?.scope;
      if (scope === 'all') {
        const c = await q`DELETE FROM tm_checkins WHERE user_id = ${user} RETURNING id`;
        const p = await q`DELETE FROM tm_planner WHERE user_id = ${user} RETURNING user_id`;
        const t = await q`DELETE FROM tm_tasks WHERE user_id = ${user} RETURNING id`;
        return res.status(200).json({ ok: true, scope, checkins: c.length, tasks: t.length, state: p.length > 0 });
      }
      if (scope === 'texts') {
        const c = await q`UPDATE tm_checkins SET texts = NULL, updated_at = now() WHERE user_id = ${user} AND texts IS NOT NULL RETURNING id`;
        await q`UPDATE tm_planner SET state = CASE WHEN state IS NULL THEN NULL ELSE state - 'notes' - 'typed' - 'gridNote' END,
          prefs = COALESCE(prefs, '{}'::jsonb) || ${JSON.stringify({ keepText: false })}::jsonb, updated_at = now() WHERE user_id = ${user}`;
        return res.status(200).json({ ok: true, scope, checkins: c.length });
      }
      return res.status(400).json({ error: 'scope는 texts 또는 all이어야 해요.' });
    }
    if (req.method === 'GET') {
      const [row] = await q`SELECT state, prefs FROM tm_planner WHERE user_id = ${user}`;
      const checkins = await q`SELECT id, at, day, slot, data, texts FROM tm_checkins WHERE user_id = ${user} ORDER BY at DESC LIMIT ${MAX_LIST}`;
      const tasks = await q`SELECT id, at, data FROM tm_tasks WHERE user_id = ${user} ORDER BY at DESC LIMIT ${MAX_TASKS}`;
      return res.status(200).json({ state: row?.state || null, prefs: { keepText: false, ...(row?.prefs || {}) }, checkins: checkins.map(c => ({ ...c, at: Number(c.at) })),
        tasks: tasks.map(t => ({ ...t.data, id: t.id, at: Number(t.at) })) });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST, DELETE'); return res.status(405).json({ error: 'GET, POST, DELETE만 받아요.' }); }
    let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    if (!isObj(body)) return res.status(400).json({ error: '잘못된 요청이에요.' });
    const prefs = cleanPrefs(body.prefs);
    const state = isObj(body.state) ? { ...body.state } : null;
    if (state && prefs && prefs.keepText === false) for (const k of TEXT_KEYS) delete state[k];
    if (state && size(state) > MAX_STATE) return res.status(413).json({ error: '상태가 너무 커요.' });
    if (prefs) {
      await q`INSERT INTO tm_planner (user_id, prefs, updated_at) VALUES (${user}, ${JSON.stringify(prefs)}::jsonb, now())
        ON CONFLICT (user_id) DO UPDATE SET prefs = COALESCE(tm_planner.prefs, '{}'::jsonb) || EXCLUDED.prefs, updated_at = now()`;
    }
    if (state) {
      await q`INSERT INTO tm_planner (user_id, state, prefs, updated_at) VALUES (${user}, ${JSON.stringify(state)}::jsonb, ${JSON.stringify({ keepText: false })}::jsonb, now())
        ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state, updated_at = now()`;
    }
    if (prefs && prefs.keepText === false) {
      await q`UPDATE tm_checkins SET texts = NULL WHERE user_id = ${user} AND texts IS NOT NULL`;
      if (!state) await q`UPDATE tm_planner SET state = state - 'notes' - 'typed' - 'gridNote' WHERE user_id = ${user} AND state IS NOT NULL`;
    }
    if (body.checkin) {
      const [row] = await q`SELECT prefs FROM tm_planner WHERE user_id = ${user}`;
      const c = cleanCheckin(body.checkin, !!row?.prefs?.keepText);
      if (!c) return res.status(400).json({ error: '체크인 기록을 읽지 못했어요.' });
      await q`INSERT INTO tm_checkins (user_id, id, at, day, slot, data, texts, updated_at)
        VALUES (${user}, ${c.id}, ${c.at}, ${c.day}, ${c.slot}, ${JSON.stringify(c.data)}::jsonb, ${c.texts ? JSON.stringify(c.texts) : null}::jsonb, now())
        ON CONFLICT (user_id, id) DO UPDATE SET at = EXCLUDED.at, day = EXCLUDED.day, slot = EXCLUDED.slot, data = EXCLUDED.data, texts = EXCLUDED.texts, updated_at = now()`;
    }
    const list = [...(body.task ? [body.task] : []), ...(Array.isArray(body.tasks) ? body.tasks.slice(0, 50) : [])];
    if (list.length) {
      const clean = list.map(cleanTask);
      if (clean.some(t => !t)) return res.status(400).json({ error: '할 일을 읽지 못했어요.' });
      const [{ n }] = await q`SELECT count(*)::int AS n FROM tm_tasks WHERE user_id = ${user}`;
      if (n + clean.length > MAX_TASKS + 50) return res.status(413).json({ error: '할 일이 너무 많아요.' });
      for (const t of clean) await q`INSERT INTO tm_tasks (user_id, id, at, data, updated_at) VALUES (${user}, ${t.id}, ${t.at}, ${JSON.stringify(t.data)}::jsonb, now())
        ON CONFLICT (user_id, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
    }
    if (typeof body.deleteTask === 'string') await q`DELETE FROM tm_tasks WHERE user_id = ${user} AND id = ${body.deleteTask}`;
    return res.status(200).json({ ok: true });
  } catch (e) { return fail(res, e); }
}

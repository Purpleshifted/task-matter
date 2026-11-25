// Task Matter planner — the signed-in person's planner state and check-in log (the planner itself is served at /planner).
// GET returns { state, prefs, checkins } (latest 120); GET ?export=1 returns every row for a JSON download.
// DELETE ?scope=texts clears typed sentences (check-ins and saved state) and turns text saving off; ?scope=all deletes every planner row.
// POST takes any of { state, prefs, checkin }:
//   state    the App's resumable state (stage, day, weights, verdicts, current check-in…), one row per person
//   prefs    { keepText }: whether typed check-in sentences may be stored; turning it off also clears stored sentences
//   checkin  one finished check-in: items asked, answers, a-f indices, text-derived indices, cues, risk; texts only with keepText
// Every query is scoped to the Clerk user id. Reachable from this site (/planner) and from the planner's own domain.
import { sql, ensureSchema, userIdFrom, sameOrigin, fail, demoCors, DEMO_ORIGINS } from './_lib/store.js';

const MAX_STATE = 80000, MAX_DATA = 20000, MAX_LIST = 120, MAX_TEXTS = 20, MAX_TEXT = 600;
const size = v => JSON.stringify(v).length;
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const TEXT_KEYS = ['notes', 'typed', 'gridNote'];
const MAX_EXPORT = 5000;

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
      return res.status(200).json({ kind: 'task-matter-planner', exportedAt: new Date().toISOString(), state: row?.state || null,
        prefs: row?.prefs || { keepText: false }, stateUpdatedAt: row?.updated_at || null, checkins: checkins.map(c => ({ ...c, at: Number(c.at) })) });
    }
    if (req.method === 'DELETE') {
      const scope = req.query?.scope;
      if (scope === 'all') {
        const c = await q`DELETE FROM tm_checkins WHERE user_id = ${user} RETURNING id`;
        const p = await q`DELETE FROM tm_planner WHERE user_id = ${user} RETURNING user_id`;
        return res.status(200).json({ ok: true, scope, checkins: c.length, state: p.length > 0 });
      }
      if (scope === 'texts') {
        const c = await q`UPDATE tm_checkins SET texts = NULL, updated_at = now() WHERE user_id = ${user} AND texts IS NOT NULL RETURNING id`;
        await q`UPDATE tm_planner SET state = CASE WHEN state IS NULL THEN NULL ELSE state - 'notes' - 'typed' - 'gridNote' END,
          prefs = ${JSON.stringify({ keepText: false })}::jsonb, updated_at = now() WHERE user_id = ${user}`;
        return res.status(200).json({ ok: true, scope, checkins: c.length });
      }
      return res.status(400).json({ error: 'scope는 texts 또는 all이어야 해요.' });
    }
    if (req.method === 'GET') {
      const [row] = await q`SELECT state, prefs FROM tm_planner WHERE user_id = ${user}`;
      const checkins = await q`SELECT id, at, day, slot, data, texts FROM tm_checkins WHERE user_id = ${user} ORDER BY at DESC LIMIT ${MAX_LIST}`;
      return res.status(200).json({ state: row?.state || null, prefs: row?.prefs || { keepText: false }, checkins: checkins.map(c => ({ ...c, at: Number(c.at) })) });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST, DELETE'); return res.status(405).json({ error: 'GET, POST, DELETE만 받아요.' }); }
    let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    if (!isObj(body)) return res.status(400).json({ error: '잘못된 요청이에요.' });
    const prefs = isObj(body.prefs) ? { keepText: body.prefs.keepText === true } : null;
    const state = isObj(body.state) ? { ...body.state } : null;
    if (state && prefs && !prefs.keepText) for (const k of TEXT_KEYS) delete state[k];
    if (state && size(state) > MAX_STATE) return res.status(413).json({ error: '상태가 너무 커요.' });
    if (prefs) {
      await q`INSERT INTO tm_planner (user_id, prefs, updated_at) VALUES (${user}, ${JSON.stringify(prefs)}::jsonb, now())
        ON CONFLICT (user_id) DO UPDATE SET prefs = EXCLUDED.prefs, updated_at = now()`;
    }
    if (state) {
      await q`INSERT INTO tm_planner (user_id, state, prefs, updated_at) VALUES (${user}, ${JSON.stringify(state)}::jsonb, ${JSON.stringify({ keepText: false })}::jsonb, now())
        ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state, updated_at = now()`;
    }
    if (prefs && !prefs.keepText) {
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
    return res.status(200).json({ ok: true });
  } catch (e) { return fail(res, e); }
}

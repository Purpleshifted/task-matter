// Task Matter — what the signed-in person made in the lab, kept in their account so the app and the device can draw it anywhere.
// GET lists the records, POST saves one or many, DELETE ?id= removes one, DELETE ?all=1 removes all of them and their tasks. Every query is scoped to the Clerk user id.
// A saved record also becomes a task in the same account (tm_tasks): the task that came from it is refreshed with the new shape
// (name, type, progress stay); a record with no task yet gets one. So what is made in the lab shows on /tasks, /planner and
// /device without opening /tasks in the same browser first. Signed out, the lab keeps everything in the browser as before.
import { sql, plannerSchema, userIdFrom, sameOrigin, fail } from './_lib/store.js';
import { isObj, cleanAxis, cleanShape, labPatch, labTask, placeOf } from './_lib/lab.js';

const MAX_RECORDS = 500, MAX_TASKS = 550, MAX_THUMB = 40000, MAX_JSON = 20000;
// the task type: one of the three axes, or an older kind that is now a group inside one (TMTypes ids, see _lib/lab.js cleanTypes);
// sub = the group inside the axis the person filed it under (kept in extra)
const KIND = /^[A-Za-z][A-Za-z0-9_-]{0,30}$/;
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const okJson = v => isObj(v) && JSON.stringify(v).length <= MAX_JSON;
export function clean(r) {
  if (!isObj(r) || typeof r.task !== 'string' || !r.task.trim() || !okJson(r.final) || !isObj(r.final.geo) || typeof r.id !== 'string' || !ID.test(r.id)) return null;
  const axis = cleanAxis(r.axis);
  const touched = isObj(r.touched) ? Object.fromEntries(Object.entries(r.touched).filter(([k, v]) => /^[a-z]{1,16}$/.test(k) && typeof v === 'boolean').slice(0, 12)) : null;
  const shape = cleanShape(r.shape), sub = typeof r.sub === 'string' && KIND.test(r.sub) ? r.sub : null;
  const extra = { ...(axis ? { axis } : {}), ...(touched ? { touched } : {}), ...(shape ? { shape } : {}), ...(sub ? { sub } : {}) };
  return {
    id: r.id, kind: typeof r.kind === 'string' && KIND.test(r.kind) ? r.kind : null, task: r.task.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80), at: Number.isFinite(r.at) ? Math.floor(r.at) : Date.now(),
    base: okJson(r.base) ? r.base : null, final: r.final, family: okJson(r.family) ? r.family : null,
    thumb: typeof r.thumb === 'string' && r.thumb.length <= MAX_THUMB && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.thumb) ? r.thumb : null,
    extra: Object.keys(extra).length ? extra : null,
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!sameOrigin(req)) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' });
  try {
    const user = await userIdFrom(req);
    await plannerSchema();
    const q = sql();
    if (req.method === 'GET') {
      const rows = await q`SELECT id, kind, task, at, base, final, family, thumb, chip, extra FROM tm_records WHERE user_id = ${user} ORDER BY at DESC LIMIT ${MAX_RECORDS}`;
      return res.status(200).json({ records: rows.map(({ extra, ...r }) => ({ ...r, ...(extra || {}), kind: r.kind || undefined, chip: r.chip || undefined, at: Number(r.at) })) });
    }
    if (req.method === 'POST') {
      let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
      const list = (Array.isArray(body?.records) ? body.records : [body?.record]).slice(0, 50).map(clean).filter(Boolean);
      if (!list.length) return res.status(400).json({ error: '저장할 기록이 없어요.' });
      const [{ n }] = await q`SELECT count(*)::int AS n FROM tm_records WHERE user_id = ${user}`;
      if (n + list.length > MAX_RECORDS + 50) return res.status(409).json({ error: '기록이 너무 많아요. 오래된 기록을 지워 주세요.' });
      const [plan] = await q`SELECT state->'axes' AS axes, state->'custom' AS custom, prefs->'types' AS types, prefs->>'pal' AS pal FROM tm_planner WHERE user_id = ${user}`;
      let tasks = 0;
      for (const r of list) {
        await q`INSERT INTO tm_records (user_id, id, kind, task, at, base, final, family, thumb, extra, updated_at)
          VALUES (${user}, ${r.id}, ${r.kind}, ${r.task}, ${r.at}, ${r.base ? JSON.stringify(r.base) : null}::jsonb, ${JSON.stringify(r.final)}::jsonb, ${r.family ? JSON.stringify(r.family) : null}::jsonb, ${r.thumb}, ${r.extra ? JSON.stringify(r.extra) : null}::jsonb, now())
          ON CONFLICT (user_id, id) DO UPDATE SET kind = COALESCE(EXCLUDED.kind, tm_records.kind), task = EXCLUDED.task, at = EXCLUDED.at, base = EXCLUDED.base, final = EXCLUDED.final, family = EXCLUDED.family, thumb = COALESCE(EXCLUDED.thumb, tm_records.thumb), extra = EXCLUDED.extra, updated_at = now()`;
        const rec = { ...r, axis: r.extra?.axis, shape: r.extra?.shape, sub: r.extra?.sub }, patch = labPatch(rec); if (!patch) continue;
        // the task made from this record: new shape, everything else as it was (filed under a group in the lab: that group too)
        const proj = rec.sub ? placeOf(r.kind, rec.sub, plan?.types).proj : null;
        const hit = await q`UPDATE tm_tasks SET data = (data - 'twist' - 'yaw' - 'pitch' - 'roll' - 'hex' - 'hex2') || ${JSON.stringify(proj ? { ...patch, proj } : patch)}::jsonb, updated_at = now()
          WHERE user_id = ${user} AND data->>'from' = ${r.id} RETURNING id`;
        if (hit.length) { tasks += hit.length; continue; }
        const [{ m }] = await q`SELECT count(*)::int AS m FROM tm_tasks WHERE user_id = ${user}`;
        if (m >= MAX_TASKS) continue;
        const t = labTask(rec, plan || null, plan?.pal); if (!t) continue;
        await q`INSERT INTO tm_tasks (user_id, id, at, data, updated_at) VALUES (${user}, ${('L' + r.id).slice(0, 40)}, ${r.at}, ${JSON.stringify(t)}::jsonb, now())
          ON CONFLICT (user_id, id) DO UPDATE SET data = EXCLUDED.data, at = EXCLUDED.at, updated_at = now()`;
        tasks++;
      }
      return res.status(200).json({ saved: list.length, tasks });
    }
    if (req.method === 'DELETE') {
      if (req.query?.all) {
        // everything this person made in the lab, and the tasks that came from it; tasks typed elsewhere stay
        const r = await q`DELETE FROM tm_records WHERE user_id = ${user} RETURNING id`;
        const t = await q`DELETE FROM tm_tasks WHERE user_id = ${user} AND data->>'from' IS NOT NULL RETURNING id`;
        return res.status(200).json({ deleted: 'all', records: r.length, tasks: t.length });
      }
      const id = String(req.query?.id || '');
      if (!ID.test(id)) return res.status(400).json({ error: '지울 기록을 찾지 못했어요.' });
      await q`DELETE FROM tm_records WHERE user_id = ${user} AND id = ${id}`;
      return res.status(200).json({ deleted: id });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: '지원하지 않는 요청이에요.' });
  } catch (e) { return fail(res, e); }
}

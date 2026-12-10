// Task Matter "now" — the link between the phone app and the round device for one signed-in person.
// The device does nothing on its own: it follows what the phone app is doing. So the app writes where it is
//   now  { day, scr, pile, vd, task: { id, name, axis, min, icon, t0, mins, state } | null, at }
// and the device writes the one answer it asks for when a task's time is up
//   ans  { id, t0, v: 'Done' | 'More' | 'Stop', mins?, at }
// GET returns { now, ans }. POST takes { now } and/or { ans }; null clears one.
// Both are kept inside the person's planner prefs (tm_planner.prefs.now / .nowAns), so there is no table of their own.
// Every query is scoped to the Clerk user id.
import { sql, plannerSchema, userIdFrom, sameOrigin, fail } from './_lib/store.js';
import { isObj } from './_lib/lab.js';

const MAX_NOW = 16000, MAX_ANS = 400;
const size = v => JSON.stringify(v).length;
const cleanNow = n => n === null ? null : isObj(n) && size(n) <= MAX_NOW && typeof n.day === 'string' && n.day.length <= 12 && (n.task === null || isObj(n.task)) ? n : undefined;
const cleanAns = a => a === null ? null
  : isObj(a) && size(a) <= MAX_ANS && typeof a.id === 'string' && a.id.length <= 60 && Number.isFinite(a.t0) && ['Done', 'More', 'Stop'].includes(a.v)
    ? { id: a.id, t0: Math.floor(a.t0), v: a.v, at: Number.isFinite(a.at) ? Math.floor(a.at) : Date.now(), ...(Number.isFinite(a.mins) ? { mins: Math.max(1, Math.min(600, Math.round(a.mins))) } : {}) }
    : undefined;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!sameOrigin(req)) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' });
  try {
    const user = await userIdFrom(req);
    await plannerSchema();
    const q = sql();
    if (req.method === 'GET') {
      const [row] = await q`SELECT prefs->'now' AS now, prefs->'nowAns' AS ans FROM tm_planner WHERE user_id = ${user}`;
      return res.status(200).json({ now: row?.now || null, ans: row?.ans || null });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'GET, POST만 받아요.' }); }
    let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    if (!isObj(body)) return res.status(400).json({ error: '잘못된 요청이에요.' });
    const put = {};
    if ('now' in body) { const n = cleanNow(body.now); if (n === undefined) return res.status(400).json({ error: '지금 상태를 읽지 못했어요.' }); put.now = n; }
    if ('ans' in body) { const a = cleanAns(body.ans); if (a === undefined) return res.status(400).json({ error: '답을 읽지 못했어요.' }); put.nowAns = a; }
    if (!Object.keys(put).length) return res.status(400).json({ error: '보낼 것이 없어요.' });
    await q`INSERT INTO tm_planner (user_id, prefs, updated_at) VALUES (${user}, ${JSON.stringify({ keepText: false, ...put })}::jsonb, now())
      ON CONFLICT (user_id) DO UPDATE SET prefs = COALESCE(tm_planner.prefs, '{}'::jsonb) || ${JSON.stringify(put)}::jsonb`;
    return res.status(200).json({ ok: true });
  } catch (e) { return fail(res, e); }
}

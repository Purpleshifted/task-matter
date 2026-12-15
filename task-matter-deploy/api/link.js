// Task Matter "link" — a round device elsewhere (the Raspberry Pi player at /play?k=…) follows a phone app by a link code,
// signed in or not (a guest, the example person in a presentation, or an account all work the same way).
// The phone app writes where it is (the same "now" record it keeps in localStorage and sends to /api/now when signed in),
// the device writes its one answer when a task's time is up, and the /device page writes how the player should behave.
//   GET  ?k=CODE                 → { now, ans, cfg }
//   POST { k, now?, ans?, cfg? } → { ok }   (null clears one)
//   GET  ?k=CODE&diag=1          → { diag }   the player's own drawing report (GPU, mode, fps, last errors); POST { k, diag }
//   GET  ?v=1                    → { v }   which deployment answers (no database): /play reloads itself when it changes
// Whoever holds the code can read and write that link and nothing else: the code is random (10+ letters), it names no person,
// and a link carries no account data. Links nobody has touched for 60 days are dropped.
// The device asks every few seconds, so reads come from Vercel's Runtime Cache in front of the table; the database is only read
// when the cache has nothing for a code (and that answer is cached too), so polling does not keep the database awake.
import { sql, sameOrigin, fail } from './_lib/store.js';
import { isObj } from './_lib/lab.js';

const CODE = /^[a-z0-9]{8,24}$/;
const MAX_NOW = 16000, MAX_ANS = 400, MAX_CFG = 400, MAX_DIAG = 24000, TTL = 6 * 3600;
const size = v => JSON.stringify(v).length;
const cleanNow = n => n === null ? null : isObj(n) && size(n) <= MAX_NOW && typeof n.day === 'string' && n.day.length <= 12 && (n.task === null || isObj(n.task)) ? n : undefined;
const cleanAns = a => a === null ? null
  : isObj(a) && size(a) <= MAX_ANS && typeof a.id === 'string' && a.id.length <= 60 && Number.isFinite(a.t0) && ['Done', 'More', 'Stop'].includes(a.v)
    ? { id: a.id, t0: Math.floor(a.t0), v: a.v, at: Number.isFinite(a.at) ? Math.floor(a.at) : Date.now(), ...(Number.isFinite(a.mins) ? { mins: Math.max(1, Math.min(600, Math.round(a.mins))) } : {}) }
    : undefined;
/* how the player behaves: demo = it plays tasks by itself when tapped, lang = en | ko, speed = minutes per second in the demo */
const cleanCfg = c => c === null ? null
  : isObj(c) && size(c) <= MAX_CFG
    ? { demo: c.demo === true, ...(c.lang === 'ko' || c.lang === 'en' ? { lang: c.lang } : {}), ...(Number.isFinite(c.speed) ? { speed: Math.max(1, Math.min(600, Math.round(c.speed))) } : {}), at: Date.now() }
    : undefined;

/* the round player's report on how it draws, so a Pi in a kiosk can be checked from afar; no personal data is asked for */
const cleanDiag = d => isObj(d) && size(d) <= MAX_DIAG ? { ...d, got: Date.now() } : undefined;

let ready = null;
const schema = () => (ready ||= (async () => {
  await sql()`CREATE TABLE IF NOT EXISTS tm_link (
    code text PRIMARY KEY, now jsonb, ans jsonb, cfg jsonb, updated_at timestamptz NOT NULL DEFAULT now())`;
  await sql()`ALTER TABLE tm_link ADD COLUMN IF NOT EXISTS diag jsonb`;
})().catch(e => { ready = null; throw e; }));

/* Only the shared Runtime Cache will do: without it getCache() falls back to a memory cache inside one function instance, which other
   instances cannot see (a write here and a read there would disagree), so then every read goes to the table. */
const shared = () => !!(globalThis[Symbol.for('@vercel/request-context')]?.get?.()?.cache || (process.env.RUNTIME_CACHE_ENDPOINT && process.env.RUNTIME_CACHE_HEADERS));
let cacheP = null;
async function cache() {
  if (!shared()) return null;
  try { return await (cacheP ||= import('@vercel/functions').then(m => m.getCache({ namespace: 'tm-link' }))); } catch { return null; }
}
const cGet = async k => { try { const c = await cache(); return c ? await c.get(k) : null; } catch { return null; } };
const cSet = async (k, v) => { try { const c = await cache(); if (c) await c.set(k, v, { ttl: TTL, name: 'tm-link' }); } catch {} };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Not from another site.' });
  try {
    if (req.method === 'GET') {
      if ((req.query?.v || new URL(req.url, 'http://x').searchParams.get('v')) === '1')
        return res.status(200).json({ v: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || '' });
      const k = String(req.query?.k || new URL(req.url, 'http://x').searchParams.get('k') || '');
      if (!CODE.test(k)) return res.status(400).json({ error: 'bad code' });
      if ((req.query?.diag || new URL(req.url, 'http://x').searchParams.get('diag')) === '1') {
        await schema();
        const [row] = await sql()`SELECT diag FROM tm_link WHERE code = ${k}`;
        return res.status(200).json({ diag: row?.diag || null });
      }
      const hit = await cGet(k);
      if (hit && typeof hit === 'object') return res.status(200).json(hit);
      await schema();
      const [row] = await sql()`SELECT now, ans, cfg FROM tm_link WHERE code = ${k}`;
      const out = { now: row?.now || null, ans: row?.ans || null, cfg: row?.cfg || null };
      await cSet(k, out);
      return res.status(200).json(out);
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'GET, POST only.' }); }
    let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    if (!isObj(body) || typeof body.k !== 'string' || !CODE.test(body.k)) return res.status(400).json({ error: 'bad request' });
    const put = {};
    if ('now' in body) { const v = cleanNow(body.now); if (v === undefined) return res.status(400).json({ error: 'bad now' }); put.now = v; }
    if ('ans' in body) { const v = cleanAns(body.ans); if (v === undefined) return res.status(400).json({ error: 'bad ans' }); put.ans = v; }
    if ('cfg' in body) { const v = cleanCfg(body.cfg); if (v === undefined) return res.status(400).json({ error: 'bad cfg' }); put.cfg = v; }
    if ('diag' in body) { const v = cleanDiag(body.diag); if (v === undefined) return res.status(400).json({ error: 'bad diag' }); put.diag = v; }
    if (!Object.keys(put).length) return res.status(400).json({ error: 'nothing to send' });
    await schema();
    const q = sql(), j = x => x === undefined ? null : JSON.stringify(x);
    const [row] = await q`INSERT INTO tm_link (code, now, ans, cfg, diag, updated_at)
      VALUES (${body.k}, ${j(put.now)}::jsonb, ${j(put.ans)}::jsonb, ${j(put.cfg)}::jsonb, ${j(put.diag)}::jsonb, now())
      ON CONFLICT (code) DO UPDATE SET
        now = CASE WHEN ${'now' in put} THEN EXCLUDED.now ELSE tm_link.now END,
        ans = CASE WHEN ${'ans' in put} THEN EXCLUDED.ans ELSE tm_link.ans END,
        cfg = CASE WHEN ${'cfg' in put} THEN EXCLUDED.cfg ELSE tm_link.cfg END,
        diag = CASE WHEN ${'diag' in put} THEN EXCLUDED.diag ELSE tm_link.diag END,
        updated_at = now()
      RETURNING now, ans, cfg`;
    await cSet(body.k, { now: row?.now || null, ans: row?.ans || null, cfg: row?.cfg || null });
    if (Math.random() < .02) await q`DELETE FROM tm_link WHERE updated_at < now() - interval '60 days'`;
    return res.status(200).json({ ok: true });
  } catch (e) { return fail(res, e); }
}

// Task Matter — a published "kit" for the demo planner: per task type, up to six of the person's own chunks (picture + task text).
// POST (from this site, signed in or not) stores a snapshot and returns its id; GET ?id= serves it to the demo, which picks
// the chunk whose task text is closest to each demo task. Nothing else from the record (values, account) is published.
import { randomBytes } from 'node:crypto';
import { sql, ensureSchema, sameOrigin, fail, KINDS, optionalUser, userIdFrom, demoCors, guessKind } from './_lib/store.js';
const MAX_PER_KIND = 6, MAX_THUMB = 90000;
const ID = /^[A-Za-z0-9]{12}$/;

function cleanKit(body) {
  const src = body && typeof body.kinds === 'object' ? body.kinds : null;
  if (!src) return null;
  const kinds = {};
  for (const k of KINDS) {
    const list = Array.isArray(src[k]) ? src[k] : [];
    const out = list.slice(0, MAX_PER_KIND).map(r => (r && typeof r.task === 'string' && typeof r.thumb === 'string'
      && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.thumb) && r.thumb.length <= MAX_THUMB) ? {
        task: r.task.replace(/[\u0000-\u001f]/g, ' ').slice(0, 80), thumb: r.thumb,
        family: typeof r.family === 'string' ? r.family.slice(0, 40) : null, at: Number.isFinite(r.at) ? Math.floor(r.at) : null,
      } : null).filter(Boolean);
    if (out.length) kinds[k] = out;
  }
  return Object.keys(kinds).length ? { v: 1, kinds } : null;
}

export default async function handler(req, res) {
  const origin = req.headers.origin;
  try {
    if (demoCors(req, res)) return res.status(204).end();
    if (req.method === 'GET' && req.query?.me === '1') {
      /* Live kit for the signed-in person: their latest records per task type, using the transparent chip pictures. */
      res.setHeader('Cache-Control', 'private, no-store');
      const user = await userIdFrom(req);
      await ensureSchema();
      const rows = await sql()`SELECT kind, task, chip, family, at FROM tm_records WHERE user_id = ${user} AND chip IS NOT NULL ORDER BY at DESC LIMIT 200`;
      const kinds = {};
      for (const r of rows) { const k = KINDS.includes(r.kind) ? r.kind : guessKind(r.task); (kinds[k] ||= []); if (kinds[k].length < MAX_PER_KIND) kinds[k].push({ task: r.task, thumb: r.chip, family: r.family?.name || null, at: Number(r.at) }); }
      return res.status(200).json({ v: 1, live: true, kinds });
    }
    if (req.method === 'GET') {
      const id = String(req.query?.id || '');
      if (!ID.test(id)) return res.status(400).json({ error: '키트 주소가 잘못됐어요.' });
      await ensureSchema();
      const rows = await sql()`SELECT kit, created_at FROM tm_kits WHERE id = ${id}`;
      if (!rows.length) return res.status(404).json({ error: '키트를 찾지 못했어요.' });
      res.setHeader('Cache-Control', 'public, max-age=3600, immutable');
      return res.status(200).json({ id, created: rows[0].created_at, ...rows[0].kit });
    }
    if (req.method === 'POST') {
      res.setHeader('Cache-Control', 'no-store');
      if (!sameOrigin(req) || !origin) return res.status(403).json({ error: '이 사이트에서만 보낼 수 있어요.' });
      let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
      const kit = cleanKit(body);
      if (!kit) return res.status(400).json({ error: '보낼 덩어리가 없어요.' });
      const user = await optionalUser(req);
      await ensureSchema();
      const id = randomBytes(9).toString('base64').replace(/[^A-Za-z0-9]/g, '').padEnd(12, 'x').slice(0, 12);
      await sql()`INSERT INTO tm_kits (id, user_id, kit) VALUES (${id}, ${user}, ${JSON.stringify(kit)}::jsonb)`;
      return res.status(200).json({ id });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: '지원하지 않는 요청이에요.' });
  } catch (e) { return fail(res, e); }
}

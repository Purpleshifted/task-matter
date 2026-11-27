// Task Matter — older published "kits" for the demo planner: per task type, up to six chunks (picture + task text).
// Read only now: GET ?id= serves a kit published earlier. The lab is the demo and keeps its records in the browser, and the
// planner demo reads them from there (same site), so nothing new is written here.
import { sql, ensureSchema, fail, demoCors } from './_lib/store.js';
const ID = /^[A-Za-z0-9]{12}$/;

export default async function handler(req, res) {
  try {
    if (demoCors(req, res)) return res.status(204).end();
    if (req.method === 'GET') {
      const id = String(req.query?.id || '');
      if (!ID.test(id)) return res.status(400).json({ error: '키트 주소가 잘못됐어요.' });
      await ensureSchema();
      const rows = await sql()`SELECT kit, created_at FROM tm_kits WHERE id = ${id}`;
      if (!rows.length) return res.status(404).json({ error: '키트를 찾지 못했어요.' });
      res.setHeader('Cache-Control', 'public, max-age=3600, immutable');
      return res.status(200).json({ id, created: rows[0].created_at, ...rows[0].kit });
    }
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: '지원하지 않는 요청이에요.' });
  } catch (e) { return fail(res, e); }
}

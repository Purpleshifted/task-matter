// Task Matter — lab records saved to an account before the lab became the demo (it now keeps records in the browser only).
// Read and delete only: GET lists them (so they can still be exported), DELETE ?id= removes one. Scoped to the Clerk user id.
import { sql, ensureSchema, userIdFrom, sameOrigin, fail } from './_lib/store.js';

const MAX_RECORDS = 500;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!sameOrigin(req)) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' });
  try {
    const user = await userIdFrom(req);
    await ensureSchema();
    const q = sql();
    if (req.method === 'GET') {
      const rows = await q`SELECT id, kind, task, at, base, final, family, thumb, chip FROM tm_records WHERE user_id = ${user} ORDER BY at DESC LIMIT ${MAX_RECORDS}`;
      return res.status(200).json({ records: rows.map(r => ({ ...r, kind: r.kind || undefined, chip: r.chip || undefined, at: Number(r.at) })) });
    }
    if (req.method === 'DELETE') {
      const id = String(req.query?.id || '');
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return res.status(400).json({ error: '지울 기록을 찾지 못했어요.' });
      await q`DELETE FROM tm_records WHERE user_id = ${user} AND id = ${id}`;
      return res.status(200).json({ deleted: id });
    }
    res.setHeader('Allow', 'GET, DELETE');
    return res.status(405).json({ error: '지원하지 않는 요청이에요.' });
  } catch (e) { return fail(res, e); }
}

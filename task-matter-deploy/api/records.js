// Task Matter — the signed-in person's saved records (task, suggestion it started from, final values, family name, thumbnail).
// GET lists them, POST upserts one or many, DELETE ?id= removes one. Every query is scoped to the Clerk user id.
import { sql, ensureSchema, userIdFrom, sameOrigin, fail, KINDS, okImage } from './_lib/store.js';

const MAX_RECORDS = 500, MAX_THUMB = 40000, MAX_JSON = 20000;
const okJson = v => v && typeof v === 'object' && JSON.stringify(v).length <= MAX_JSON;
function clean(r) {
  if (!r || typeof r !== 'object' || typeof r.task !== 'string' || !okJson(r.final)) return null;
  const id = typeof r.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(r.id) ? r.id : null;
  if (!id) return null;
  return {
    id, kind: KINDS.includes(r.kind) ? r.kind : null, task: r.task.replace(/[\u0000-\u001f]/g, ' ').slice(0, 80), at: Number.isFinite(r.at) ? Math.floor(r.at) : Date.now(),
    base: okJson(r.base) ? r.base : null, final: r.final, family: okJson(r.family) ? r.family : null,
    thumb: typeof r.thumb === 'string' && r.thumb.startsWith('data:image/') && r.thumb.length <= MAX_THUMB ? r.thumb : null,
    chip: okImage(r.chip, 90000) ? r.chip : null,
  };
}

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
    if (req.method === 'POST') {
      let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
      const list = (Array.isArray(body?.records) ? body.records : [body?.record]).slice(0, 100).map(clean).filter(Boolean);
      if (!list.length) return res.status(400).json({ error: '저장할 기록이 없어요.' });
      const [{ n }] = await q`SELECT count(*)::int AS n FROM tm_records WHERE user_id = ${user}`;
      if (n + list.length > MAX_RECORDS + 100) return res.status(409).json({ error: '기록이 너무 많아요. 오래된 기록을 지워 주세요.' });
      for (const r of list) {
        await q`INSERT INTO tm_records (user_id, id, kind, task, at, base, final, family, thumb, chip, updated_at)
          VALUES (${user}, ${r.id}, ${r.kind}, ${r.task}, ${r.at}, ${r.base ? JSON.stringify(r.base) : null}::jsonb, ${JSON.stringify(r.final)}::jsonb, ${r.family ? JSON.stringify(r.family) : null}::jsonb, ${r.thumb}, ${r.chip}, now())
          ON CONFLICT (user_id, id) DO UPDATE SET kind = COALESCE(EXCLUDED.kind, tm_records.kind), task = EXCLUDED.task, at = EXCLUDED.at, base = EXCLUDED.base, final = EXCLUDED.final, family = EXCLUDED.family, thumb = COALESCE(EXCLUDED.thumb, tm_records.thumb), chip = COALESCE(EXCLUDED.chip, tm_records.chip), updated_at = now()`;
      }
      return res.status(200).json({ saved: list.length });
    }
    if (req.method === 'DELETE') {
      const id = String(req.query?.id || '');
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return res.status(400).json({ error: '지울 기록을 찾지 못했어요.' });
      await q`DELETE FROM tm_records WHERE user_id = ${user} AND id = ${id}`;
      return res.status(200).json({ deleted: id });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: '지원하지 않는 요청이에요.' });
  } catch (e) { return fail(res, e); }
}

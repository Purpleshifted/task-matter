// Connection check for the record store (no user data): creates the table if needed and reports whether Postgres answers.
import { sql, ensureSchema, dbUrl, dbRegion } from './_lib/store.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!dbUrl()) return res.status(200).json({ db: 'not-connected', auth: !!process.env.CLERK_SECRET_KEY });
  try { await ensureSchema(); const [{ ok }] = await sql()`SELECT 1 AS ok`; return res.status(200).json({ db: ok === 1 ? 'ok' : 'unexpected', region: dbRegion(), fn: process.env.VERCEL_REGION || null, auth: !!process.env.CLERK_SECRET_KEY }); }
  catch (e) { return res.status(500).json({ db: 'error', detail: process.env.VERCEL_ENV !== 'production' ? String(e.message).slice(0, 200) : undefined }); }
}

// Shared helpers for the account-backed record store: Clerk session check + Neon Postgres (serverless HTTP driver).
import { neon } from '@neondatabase/serverless';
import { verifyToken } from '@clerk/backend';
// The Neon integration may add a project prefix (TASK_MATTER_DATABASE_URL); accept either name.
export const dbUrl = () => process.env.DATABASE_URL || process.env.TASK_MATTER_DATABASE_URL || '';
// Region from the host name only (e.g. aws-ap-southeast-1), never the address itself.
export const dbRegion = () => { try { const m = new URL(dbUrl()).hostname.match(/\.([a-z]{2}-[a-z]+-\d)\.aws/); return m ? m[1] : null; } catch { return null; } };

let sqlClient = null, ready = null;
export const sql = () => {
  if (!dbUrl()) throw Object.assign(new Error('DB가 아직 연결되지 않았어요.'), { status: 503 });
  return (sqlClient ||= neon(dbUrl()));
};
/* Created on first use so there is no separate migration step. */
export function ensureSchema() {
  return (ready ||= (async () => {
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS tm_records (
      user_id text NOT NULL, id text NOT NULL, task text NOT NULL, at bigint NOT NULL,
      base jsonb, final jsonb NOT NULL, family jsonb, thumb text,
      updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, id))`;
    await q`CREATE INDEX IF NOT EXISTS tm_records_user_at ON tm_records (user_id, at DESC)`;
    await q`ALTER TABLE tm_records ADD COLUMN IF NOT EXISTS kind text`;
    await q`ALTER TABLE tm_records ADD COLUMN IF NOT EXISTS chip text`;
    /* what the lab keeps next to the values: the base shape picked for the task type + how it was bent, which values the person moved */
    await q`ALTER TABLE tm_records ADD COLUMN IF NOT EXISTS extra jsonb`;
    /* Published snapshots for the demo planner: per task type, a few pictures with their task text. Read by id only. */
    await q`CREATE TABLE IF NOT EXISTS tm_kits (id text PRIMARY KEY, user_id text, kit jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`;
  })().catch(e => { ready = null; throw e; }));
}
/* The planner's tables (state + prefs per person, check-ins, tasks). Lab records also write tasks, so this lives here. */
let plannerReady = null;
export function plannerSchema() {
  return (plannerReady ||= (async () => {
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
  })().catch(e => { plannerReady = null; throw e; }));
}
export async function userIdFrom(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) throw Object.assign(new Error('로그인이 필요해요.'), { status: 401 });
  if (!process.env.CLERK_SECRET_KEY) throw Object.assign(new Error('로그인이 아직 연결되지 않았어요.'), { status: 503 });
  try {
    const payload = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
    if (!payload || !payload.sub) throw new Error('no subject');
    return payload.sub;
  } catch { throw Object.assign(new Error('로그인 정보가 만료됐어요. 다시 로그인해 주세요.'), { status: 401 }); }
}
export const sameOrigin = req => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } };
export const fail = (res, e) => res.status(e.status || 500).json({ error: e.status ? e.message : '저장소 오류가 났어요.' + (process.env.VERCEL_ENV !== 'production' ? ' ' + String(e.message).slice(0, 200) : '') });

/* Other origins allowed to call these APIs with CORS. The separate demo domain was deleted (the planner is /planner here), so none. */
export const DEMO_ORIGINS = [];
export function demoCors(req, res, methods = 'GET') {
  const o = req.headers.origin;
  if (o && DEMO_ORIGINS.includes(o)) {
    res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', methods); res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  return req.method === 'OPTIONS';
}

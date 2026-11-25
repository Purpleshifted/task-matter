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
    /* Published snapshots for the demo planner: per task type, a few pictures with their task text. Read by id only. */
    await q`CREATE TABLE IF NOT EXISTS tm_kits (id text PRIMARY KEY, user_id text, kit jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`;
  })().catch(e => { ready = null; throw e; }));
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

export const KINDS = ['project', 'weekly', 'chores', 'classes'];
/* Signed-in user id when a valid token is sent, otherwise null (for endpoints that also work signed out). */
export async function optionalUser(req) { try { return await userIdFrom(req); } catch (e) { if (e.status === 401 && !(req.headers.authorization || '').startsWith('Bearer ')) return null; throw e; } }

/* The demo planner lives on its own domain; it may read this site's public config and the signed-in person's own kit. */
export const DEMO_ORIGINS = ['https://task-matter-demo.vercel.app'];
export function demoCors(req, res, methods = 'GET') {
  const o = req.headers.origin;
  if (o && DEMO_ORIGINS.includes(o)) {
    res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', methods); res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  return req.method === 'OPTIONS';
}
const KIND_RX = [['classes', /수업|강의|과제|레포트|리포트|시험|퀴즈|읽기\s*자료|lecture|homework/i], ['chores', /빨래|청소|설거지|장보기|분리수거|쓰레기|세탁|요리|화분|이불|욕실|냉장고|필터|집\s*정리/], ['weekly', /주간|회고|이메일|메일|답장|정산|미팅|회의|보고|일정|계획|가계부|예약|연락/]];
export const guessKind = t => { for (const [k, rx] of KIND_RX) if (rx.test(t || '')) return k; return 'project'; };
export const okImage = (v, max) => typeof v === 'string' && v.length <= max && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

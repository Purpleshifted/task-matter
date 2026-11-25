// Free-text check-in → six affect indices (hybrid LLM EMA). Used by the planner at /planner (same file as the planner's own domain).
// The fixed-item answers stay the backbone; this endpoint only turns what the person typed into
// index evidence with a confidence, so the client can blend it in or fall back to its own lexicon.
// Indices (0-100): a valence, b arousal, c positive affect (I-PANAS-SF PA), d negative affect
// (I-PANAS-SF NA, BDI/BAI themes), e room vs load, f approach vs avoidance.
import { sameOrigin } from './_lib/store.js';

const MODELS = ['anthropic/claude-haiku-5.5', 'anthropic/claude-haiku-4.5'];
// Used while the team has no AI Gateway credits (paid models answer 403 "free tier"), same as task-matter's api/shape.js.
const FREE_MODEL = 'nvidia/nemotron-3.5-lightning-free';
const GATEWAY = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const KEYS = ['a', 'b', 'c', 'd', 'e', 'f'];
const CUES = ['sad', 'hopeless', 'anxious', 'angry', 'tired', 'burnout', 'overwhelm', 'avoid', 'blame', 'scatter', 'hope', 'calm'];

const SYSTEM = `You score short Korean check-in messages from an ADHD planner user into six affect indices.
Return ONLY a JSON object, no prose, with this shape:
{"indices":{"a":{"v":0-100|null,"c":0-1},"b":{...},"c":{...},"d":{...},"e":{...},"f":{...}},
 "cues":[...],"risk":"none"|"watch"|"urgent","evidence":["short quote from the text", ...],"reply":"..."}
Index meanings (0 = low end, 100 = high end, 50 = neutral):
 a valence: unpleasant(0) to pleasant(100) (Affect Grid x axis)
 b arousal: sleepy, drained(0) to activated, wired(100) (Affect Grid y axis)
 c positive affect: none(0) to strong (100): active, alert, inspired, determined, attentive (I-PANAS-SF PA)
 d negative affect: none(0) to strong(100): upset, nervous, afraid, ashamed, hostile; also sadness, hopelessness, self-blame, worry, tension (BDI/BAI themes)
 e room vs load: overwhelmed, no capacity(0) to spacious, able to take things on(100)
 f approach: avoiding, putting things off(0) to wanting to start, reach out, try(100)
Rules:
 - v is null and c is 0 when the text says nothing about that index. Never guess from nothing.
 - c is your confidence (0-1). Short or vague text gets low confidence.
 - Handle Korean negation ("안 좋아", "피곤하지 않아") and intensity ("너무", "조금").
 - cues: zero or more of ${CUES.join(', ')}. overwhelm = frozen by the size of tasks; scatter = drifting to easy side tasks; burnout = ran hot then crashed; blame = self-blame, shame or guilt; avoid = putting tasks off.
 - risk: "urgent" for any mention of wanting to die, suicide, self-harm or disappearing; "watch" for strong hopelessness or worthlessness; otherwise "none".
 - evidence: up to 3 exact short quotes that drove the scores.
 - reply: one short, warm Korean sentence (max 40 characters) that acknowledges the message without advice or diagnosis.
If a "question" is given, the text is an answer to it; still score all six indices from the text alone.`;

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

function normalize(raw) {
  const out = { indices: {}, cues: [], risk: 'none', evidence: [], reply: '' };
  const ix = (raw && raw.indices) || {};
  for (const k of KEYS) {
    const it = ix[k] || {};
    const v = typeof it.v === 'number' ? clamp(Math.round(it.v), 0, 100) : null;
    out.indices[k] = { v, c: v == null ? 0 : clamp(Number(it.c) || 0, 0, 1) };
  }
  if (Array.isArray(raw && raw.cues)) out.cues = raw.cues.filter(c => CUES.includes(c)).slice(0, 6);
  if (['none', 'watch', 'urgent'].includes(raw && raw.risk)) out.risk = raw.risk;
  if (Array.isArray(raw && raw.evidence)) out.evidence = raw.evidence.filter(s => typeof s === 'string').map(s => s.slice(0, 60)).slice(0, 3);
  if (typeof (raw && raw.reply) === 'string') out.reply = raw.reply.slice(0, 80);
  return out;
}

function parseJSON(s) {
  if (!s) return null;
  const m = s.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch (_) { return null; }
}

async function callModel(model, token, text, question, signal) {
  const user = (question ? `question: ${question}\n` : '') + `text: ${text}`;
  const free = model === FREE_MODEL;
  const r = await fetch(GATEWAY, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({
      model,
      max_tokens: free ? 1000 : 600,
      temperature: 0,
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
      ...(free ? { reasoning_effort: 'none', response_format: { type: 'json_object' } } : {}),
    }),
  });
  if (!r.ok) {
    const e = new Error(`gateway ${r.status}: ${(await r.text()).slice(0, 200)}`);
    e.freeTier = r.status === 403 && /free tier/i.test(e.message);
    throw e;
  }
  const j = await r.json();
  const parsed = parseJSON(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content);
  if (!parsed) throw new Error('unparseable model output');
  return normalize(parsed);
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (!sameOrigin(req)) { res.status(403).json({ error: 'other origin' }); return; }
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (_) { body = {}; } }
  const q = req.query || {};
  const text = String(body.text || q.text || '').trim().slice(0, 600);
  const question = String(body.question || q.question || '').slice(0, 200);
  if (req.method === 'GET' && !text) { res.status(200).json({ ok: true, models: [...MODELS, FREE_MODEL] }); return; }
  if (!text) { res.status(400).json({ error: 'text required' }); return; }
  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (!token) { res.status(503).json({ error: 'no gateway credentials' }); return; }
  const errors = [];
  const queue = [...MODELS];
  while (queue.length) {
    const model = queue.shift();
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), model === FREE_MODEL ? 9500 : 9000);
    try {
      const out = await callModel(model, token, text, question, ctl.signal);
      clearTimeout(t);
      res.status(200).json({ ...out, source: 'ai', model });
      return;
    } catch (e) {
      clearTimeout(t);
      errors.push(`${model}: ${e.message}`);
      // No credits: the other paid model would fail the same way, so go straight to the free model.
      if (e.freeTier && model !== FREE_MODEL) { queue.length = 0; queue.push(FREE_MODEL); }
    }
  }
  res.status(502).json({ error: 'all models failed', detail: errors });
}

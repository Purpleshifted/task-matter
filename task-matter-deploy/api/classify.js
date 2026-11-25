// Task Matter — Jev (TypeSafe AI) judges the object in two layers, in one call, with calibrated choices and scores instead of prose.
//   Shape layer (what the object is):  family = which base shape does it read as · variation = how far has it moved from that base.
//   Task layer  (what the task calls for): task_shape = which base shape suits this task as an object · mood_strength = how strongly
//               the felt mood should bend it away from a clean base shape.
//   Both together: fit = how well the object as it now looks carries this task and its mood.
// The browser sends the shape's invariant summary, what was moved, its nearest-prototype probabilities, and — for the task layer —
// the task text, its type (프로젝트·주간·집안일·수업), the five felt values (무게·끌림·긴장·급함·하나됨) and its own local task-layer
// guess as evidence. The task layer is optional: without `task` the call is the old shape-only one. The browser keeps its local
// answer for any layer Jev can't give.

const DECISIONS = 'https://ai-gateway.vercel.sh/v1/decisions';
const MODEL = 'typesafe-ai/jev';
/* Cloudflare Workers AI route (used first when CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN are set): Jev itself, then
   Cloudflare's own Clef-flash, which takes the same System One questions, if the account can't run the partner model. */
const CF_MODELS = ['typesafe/jev', '@cf/cloudflare/clef-flash'];
const FAMILY_Q = 'Shape layer. Using only state.object (the geometry summary, the shape it was built from, what was moved, and the nearest-prototype probabilities), which base shape does this object now read as? Ignore the task here.';
const VARIATION_Q = 'Shape layer. Using only state.object, how far has this object moved away from the plain base shape it was built from?';
const TASK_SHAPE_Q = 'Task layer. Using only state.task (the task text, its type, the five felt values and the local guess), which base shape would carry this task best as a small object? Read each option as what kind of action it stands for. Ignore how the object looks now.';
const STRENGTH_Q = 'Task layer. Using only state.task, how strongly should the felt values bend the object away from a clean, calm base shape? Values near 0.5 are neutral; far from 0.5 in any direction, and especially high weight, tension or urgency or low pull or cohesion, call for more bending.';
const FIT_Q = 'Both layers together. Given what the task calls for (state.task) and what the object now is (state.object), how well does the object as it looks now carry this task and its felt mood?';

const SHAPES = {
  blob: 'blob · 덩어리: soft irregular lump with no clear structure',
  pebble: 'pebble · 조약돌: low, wide, settled rounded stone',
  box: 'box · 상자: cube with flat faces and rounded edges',
  pillar: 'pillar · 기둥: upright cylinder',
  cone: 'cone · 뿔: wide base narrowing to one point',
  ring: 'ring · 고리: torus, a single hole through the middle',
  crystal: 'crystal · 결정: hexagonal crystal with flat facets, pointed ends',
  star: 'star · 별: lumpy body with several blunt arms',
  capsule: 'capsule · 알약: one straight tube with round ends',
  arch: 'arch · 아치: one tube bent into a U, legs may end in balls',
  coil: 'coil · 스프링: tube wound into a helix, open ends',
  knot: 'knot · 매듭: closed tube tied into a trefoil knot',
  link: 'link · 사슬: two interlocked rings',
  peanut: 'peanut · 땅콩: two spheres melted together with a waist',
  cluster: 'cluster · 뭉치: several spheres melted around a centre',
  ribbed: 'ribbed · 주름구: sphere with vertical grooves like a pumpkin',
  gem: 'gem · 다면체: polyhedron (4–20 flat faces) with slightly rounded edges',
  stack: 'stack · 원판 쌓기: two to four separate flat discs stacked',
  twistbar: 'twistbar · 비튼 기둥: polygonal prism twisted along its height',
  sparkle: 'sparkle · 반짝 별: concave four- or six-pointed star, pillowy',
  burst: 'burst · 성게: ball with many long spikes',
  flower: 'flower · 꽃: flat disc with round petals around the edge',
  frame: 'frame · 큐브 틀: hollow cube made only of its twelve edges',
  honeycomb: 'honeycomb · 벌집: flat panel of joined hexagonal rings',
};
/* What each base shape stands for as an action (from the lab's shape hints and example tasks). Used as the task-layer criteria. */
const TASK_MEANING = {
  blob: 'blob · 덩어리: still unshaped; an idea or intention not yet a clear action',
  pebble: 'pebble · 조약돌: small, settled, long-postponed thing to put back in place',
  box: 'box · 상자: tidy, contained, check-off item with clear edges',
  pillar: 'pillar · 기둥: one upright anchor that holds the day or a habit in place',
  cone: 'cone · 뿔: converges on one point; a deadline or one decisive push',
  ring: 'ring · 고리: comes round again; a recurring loop',
  crystal: 'crystal · 결정: firm, clarified, well-formed outcome',
  star: 'star · 별: reaches out in several directions at once',
  capsule: 'capsule · 알약: the simplest single action, done in one go',
  arch: 'arch · 아치: getting from here to there; leaving, arriving, a short trip',
  coil: 'coil · 스프링: repeated daily, builds up by repetition',
  knot: 'knot · 매듭: tangled or stuck; something to untie or sort out',
  link: 'link · 사슬: connects two things or people; continues from what came before',
  peanut: 'peanut · 땅콩: two steps joined into one (do this, then that)',
  cluster: 'cluster · 뭉치: many small errands bundled together',
  ribbed: 'ribbed · 주름구: steady section-by-section work through something long',
  gem: 'gem · 다면체: deciding, finalising, submitting',
  stack: 'stack · 원판 쌓기: layered, done in order, piling up',
  twistbar: 'twistbar · 비튼 기둥: strained, enduring something uncomfortable, setting a twisted plan straight',
  sparkle: 'sparkle · 반짝 별: bright and rewarding; good news, a small treat, a flash of idea',
  burst: 'burst · 성게: prickly; demands from all sides, sensitive feedback, urgent complaints',
  flower: 'flower · 꽃: caring and warm; tending a relationship or a plant',
  frame: 'frame · 큐브 틀: skeleton first; outline, structure, scaffolding',
  honeycomb: 'honeycomb · 벌집: many cells to fill; planning slots, splitting roles',
};
const KINDS = { project: '프로젝트 (a multi-step project)', weekly: '주간 (weekly admin: mail, meetings, money, plans)', chores: '집안일 (household chores)', classes: '수업 (classes, coursework, study)' };
const STRENGTH = [
  { label: 'still', description: '마음이 거의 드러나지 않아도 됨 — 깨끗한 기본 도형' },
  { label: 'light', description: '마음이 살짝 묻어남' },
  { label: 'clear', description: '마음이 형태를 뚜렷하게 바꿈' },
  { label: 'strong', description: '마음이 형태를 크게 휘고 흔듦' },
];
const FIT = [
  { label: 'off', description: '할 일과 어긋남' },
  { label: 'loose', description: '할 일과 조금 맞음' },
  { label: 'good', description: '할 일과 잘 맞음' },
  { label: 'exact', description: '할 일과 딱 맞음' },
];
const LEVELS = [
  { label: 'base', description: '그대로의 기본 도형' },
  { label: 'light', description: '살짝 변형됨' },
  { label: 'clear', description: '뚜렷하게 변형됨' },
  { label: 'other', description: '다른 기본 도형처럼 보일 만큼 변형됨' },
];

const num = (v, lo = 0, hi = 1) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);

function buildState(b) {
  const d = b.descriptor || {}, mods = b.modifiers || {}, local = b.local || {};
  const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, num(o[k])]).filter(([, v]) => v !== null));
  const localProbs = Object.fromEntries(Object.entries(local).filter(([k]) => SHAPES[k]).map(([k, v]) => [k, num(v)]).filter(([, v]) => v !== null).slice(0, 5));
  return {
    built_from: SHAPES[b.built_from] ? b.built_from : 'blob',
    moved_from_base: pick(mods, ['twist', 'taper', 'stretch', 'facet', 'pa', 'pb', 'angularity', 'irregularity', 'entanglement', 'porosity', 'texture', 'sag']),
    symmetry_folds: Number.isInteger(mods.fold) ? Math.max(0, Math.min(8, mods.fold)) : 0,
    flipped: !!mods.flip,
    geometry: {
      holes: Number.isInteger(d.holes) ? Math.max(0, Math.min(8, d.holes)) : null,
      separate_parts: Number.isInteger(d.parts) ? Math.max(1, Math.min(8, d.parts)) : null,
      middle_to_long_axis: num(d.pca && d.pca[0]),
      short_to_long_axis: num(d.pca && d.pca[1]),
      spikiness: num(d.radial, 0, 3),
      surface_vs_volume_log: num(d.compact, -2, 8),
      normal_direction_entropy: num(d.normalEntropy),
    },
    nearest_prototype_probabilities: localProbs,
  };
}

/* Task layer input: text (cut to 80 chars), type, the five felt values, and the browser's own task-layer guess. null when absent. */
function buildTask(t) {
  if (!t || typeof t !== 'object') return null;
  const text = typeof t.text === 'string' ? t.text.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  const m = t.mood || {};
  const felt = Object.fromEntries(['weight', 'pull', 'tension', 'urgency', 'cohesion'].map(k => [k, num(m[k])]).filter(([, v]) => v !== null));
  if (!text && Object.keys(felt).length < 3) return null;
  const local = Object.fromEntries(Object.entries(t.local || {}).filter(([k]) => SHAPES[k]).map(([k, v]) => [k, num(v)]).filter(([, v]) => v !== null).slice(0, 5));
  return {
    text: text || null,
    type: KINDS[t.kind] || null,
    felt_values_0_to_1: felt,
    felt_value_meaning: {
      weight: '무게 — how heavy it feels (0 feather … 1 boulder)',
      pull: '끌림 — how much the hand goes to it (0 avoided … 1 excited)',
      tension: '긴장 — how tense the body gets (0 calm … 1 breathless)',
      urgency: '급함 — how soon it is due (0 someday … 1 today)',
      cohesion: '하나됨 — how clearly it is one defined action (0 raw … 1 one finished action)',
    },
    local_task_shape_guess: local,
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // GET /api/classify?check=1 asks Jev about one fixed sample (a twisted pillar) so the connection can be checked without the app.
  const check = req.method === 'GET' && req.query && req.query.check === '1';
  if (req.method !== 'POST' && !check) { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST만 받아요.' }); }
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' }); } catch { return res.status(403).json({ error: '잘못된 요청이에요.' }); } }
  let body = check ? { built_from: 'pillar', modifiers: { twist: 0.4, fold: 0 }, descriptor: { holes: 0, parts: 1, pca: [0.35, 0.33], radial: 0.2, compact: 1.4, normalEntropy: 0.6 }, local: { pillar: 0.7, twistbar: 0.2 },
    task: { text: '꼬여 버린 계획 바로잡기', kind: 'project', mood: { weight: 0.7, pull: 0.3, tension: 0.7, urgency: 0.5, cohesion: 0.4 }, local: { twistbar: 0.5, knot: 0.3 } } } : req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: '형태 정보가 없어요.' });
  const object = buildState(body), task = buildTask(body.task);
  const state = task ? { object, task } : { object };
  const cf = process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN;
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  const tried = [];
  /* A provider that rejects the layered request outright (400/413/422) is asked again with the shape layer only. */
  const layered = ask => async (...a) => { let r = await ask(state, ...a); if (!r.ok && state.task && [400, 413, 422].includes(r.status)) { const s = await ask({ object }, ...a); if (s.ok) { s.out.taskLayer = 'rejected'; r = s; } } return r; };
  const cfAsk = layered(askCloudflare), gwAsk = layered(askGateway);
  if (cf) for (const model of CF_MODELS) {
    const r = await cfAsk(model);
    if (r.ok) return res.status(200).json(r.out);
    tried.push(`${model} ${r.status}${check ? ' ' + r.detail : ''}`);
    if (r.status && r.status < 500 && ![400, 401, 402, 403, 404, 429].includes(r.status)) break;
  }
  if (token) {
    const r = await gwAsk(token);
    if (r.ok) return res.status(200).json(r.out);
    tried.push(`gateway ${r.status}${(check || process.env.VERCEL_ENV !== 'production') ? ' ' + r.detail : ''}`);
  }
  if (!tried.length) return res.status(503).json({ error: 'Jev 연결 정보가 없어요.' });
  return res.status(502).json({ error: 'Jev 응답 오류: ' + tried.join(' / ') });
}

async function timed(url, init) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch(url, { ...init, signal: controller.signal });
    const data = await r.json().catch(() => ({}));
    return { status: r.status, okHttp: r.ok, data };
  } catch (error) { return { status: error.name === 'AbortError' ? 504 : 0, okHttp: false, data: { error: error.name === 'AbortError' ? 'timeout' : 'network' } }; }
  finally { clearTimeout(timer); }
}

/* Both providers answer { model, answers } (Cloudflare wraps it in result, sometimes twice); answers may be a list or a map. */
function shapeAnswer(data, fallbackModel, via) {
  let d = data; for (let i = 0; i < 3 && d && !d.answers && d.result; i++) d = d.result;
  if (!d || !d.answers) return null;
  const answers = Array.isArray(d.answers) ? d.answers : Object.entries(d.answers).map(([name, a]) => ({ name, ...a }));
  const fam = answers.find(a => a.name === 'family') || {}, vari = answers.find(a => a.name === 'variation') || {};
  if (!SHAPES[fam.choice]) return null;
  const probs = Object.entries(fam.probabilities || {}).filter(([k]) => SHAPES[k]).map(([k, v]) => [k, num(v) ?? 0]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const level = scoreLevel(vari, LEVELS);
  const out = {
    source: 'jev', via, model: d.model || fallbackModel,
    choice: fam.choice, p: num(fam.probabilities?.[fam.choice]) ?? num(fam.confidence) ?? 0, confidence: num(fam.confidence),
    probs, variation: level ? level.label : null, variationConfidence: num(vari.confidence),
    task: null, fit: null,
  };
  /* Task layer and the joint fit, when asked and answered. A missing task answer leaves the shape layer standing. */
  const ts = answers.find(a => a.name === 'task_shape'), st = answers.find(a => a.name === 'mood_strength'), ft = answers.find(a => a.name === 'fit');
  if (ts && SHAPES[ts.choice]) {
    const all = Object.entries(ts.probabilities || {}).filter(([k]) => SHAPES[k]).map(([k, v]) => [k, num(v) ?? 0]).sort((a, b) => b[1] - a[1]);
    const strength = st ? scoreLevel(st, STRENGTH) : null;
    out.task = {
      choice: ts.choice, p: num(ts.probabilities?.[ts.choice]) ?? num(ts.confidence) ?? 0, confidence: num(ts.confidence), probs: all.slice(0, 3),
      strength: strength ? strength.label : null, strengthConfidence: st ? num(st.confidence) : null,
    };
    /* agreement: how high the shape layer's answer sits in the task layer's own ranking (1 = the task's first pick). */
    const top = all.length ? all[0][1] : 0, here = (all.find(([k]) => k === out.choice) || [0, 0])[1];
    const fl = ft ? scoreLevel(ft, FIT) : null;
    out.fit = { level: fl ? fl.label : null, confidence: ft ? num(ft.confidence) : null, agreement: top > 0 ? Math.round((here / top) * 100) / 100 : null };
  }
  return out;
}
function scoreLevel(a, levels) {
  if (!a) return null;
  if (typeof a.score === 'number') return levels[Math.max(0, Math.min(levels.length - 1, Math.round(a.score)))];
  return levels.find(l => l.label === a.score || l.label === a.choice) || null;
}
const short = d => JSON.stringify(d?.errors?.[0]?.message || d?.error?.message || d?.error || d).slice(0, 220);

async function askCloudflare(state, model) {
  const questions = {
    family: { type: 'choice', instructions: FAMILY_Q, criteria: Object.fromEntries(Object.entries(SHAPES)) },
    variation: { type: 'score', instructions: VARIATION_Q, criteria: LEVELS.map(l => `${l.label}: ${l.description}`) },
  };
  if (state.task) {
    questions.task_shape = { type: 'choice', instructions: TASK_SHAPE_Q, criteria: { ...TASK_MEANING } };
    questions.mood_strength = { type: 'score', instructions: STRENGTH_Q, criteria: STRENGTH.map(l => `${l.label}: ${l.description}`) };
    questions.fit = { type: 'score', instructions: FIT_Q, criteria: FIT.map(l => `${l.label}: ${l.description}`) };
  }
  const input = { state, questions };
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID)}/ai/run`;
  const r = await timed(url, { method: 'POST', headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, input }) });
  const out = r.okHttp ? shapeAnswer(r.data, model, 'cloudflare') : null;
  return out ? { ok: true, out } : { ok: false, status: r.okHttp ? 502 : r.status, detail: r.okHttp ? 'no family answer' : short(r.data) };
}

async function askGateway(state, token) {
  const payload = {
    model: MODEL, input: JSON.stringify(state),
    questions: [
      { type: 'choice', name: 'family', instructions: FAMILY_Q, choices: Object.entries(SHAPES).map(([value, description]) => ({ value, description })) },
      { type: 'score', name: 'variation', instructions: VARIATION_Q, levels: LEVELS },
      ...(state.task ? [
        { type: 'choice', name: 'task_shape', instructions: TASK_SHAPE_Q, choices: Object.entries(TASK_MEANING).map(([value, description]) => ({ value, description })) },
        { type: 'score', name: 'mood_strength', instructions: STRENGTH_Q, levels: STRENGTH },
        { type: 'score', name: 'fit', instructions: FIT_Q, levels: FIT },
      ] : []),
    ],
    providerOptions: { gateway: { zeroDataRetention: true } },
  };
  const r = await timed(DECISIONS, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const out = r.okHttp ? shapeAnswer(r.data, MODEL, 'vercel') : null;
  return out ? { ok: true, out } : { ok: false, status: r.okHttp ? 502 : r.status, detail: r.okHttp ? 'no family answer' : short(r.data) };
}

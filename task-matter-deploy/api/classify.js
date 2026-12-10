// Task Matter — Jev (TypeSafe AI) judges the object in two layers, in one call, with calibrated choices and scores instead of prose.
//   Shape layer (what the object is):  family = which base shape does it read as · variation = how far has it moved from that base.
//   Task layer  (what the task calls for): task_shape = which base shape suits this task as an object · mood_strength = how strongly
//               the felt mood should bend it away from a clean base shape.
//   Both together: fit = how well the object as it now looks carries this task and its mood.
// Modes (picked from the body): shape (no task) · layered (descriptor + task, all five) · task (task only: task_shape + mood_strength)
//   · task+fit (task + built_from/modifiers without a descriptor, e.g. the planner's 2D icons: task_shape + mood_strength + fit).
//   task.choices (≥2 shape ids) restricts task_shape to shapes the caller can draw.
// Colour layer (opt-in with colour: true, any mode with a task): colour_hue (Choice, 14 hue families), colour_lightness and
//   colour_vividness (Scores, 4 steps) read from the task, the felt values and the object together.
//   The browser turns them into an OKLCH colour; its own fallback is 마음 색.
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
const TASK_SHAPE_Q = 'Task layer. Using only state.task (the task text, its type, the five felt values, the task\'s own valence and arousal when given, and the local guess), which base shape would carry this task best as a small object? Read each option as what kind of action it stands for; an unpleasant, high-arousal task leans to prickly, strained or tangled shapes, a pleasant calm one to soft, warm or settled ones. Ignore how the object looks now.';
const STRENGTH_Q = 'Task layer. Using only state.task, how strongly should the felt values bend the object away from a clean, calm base shape? Values near 0.5 are neutral; far from 0.5 in any direction, and especially high weight, tension or urgency or low pull or cohesion, call for more bending. When the task\'s own valence and arousal are given, low valence and high arousal call for more bending too.';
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
const COLOUR_Q = 'Colour layer. Considering everything together — state.task (what the task is, its type, the five felt values) and state.object (what shape it is, its material) — which hue family should this object be so that its colour carries how this task feels? Pick from the felt meaning, not from habit; do not default to blue.';
const LIGHT_Q = 'Colour layer. How light should that colour be? Heavier, more avoided tasks sit deeper; lighter, more wanted ones paler. Also keep it readable on the object\'s material.';
const VIVID_Q = 'Colour layer. How vivid (saturated) should that colour be? More arousal (tension, urgency) and a stronger felt mood call for more vivid; calm, settled tasks for muted.';
const HUES = {
  red: 'red · 빨강: alarm, heat, intensity', coral: 'coral · 산호: warm, lively, friendly urgency', orange: 'orange · 주황: energetic, active, approachable',
  amber: 'amber · 호박: warm, steady, a little weighty', yellow: 'yellow · 노랑: bright, light, optimistic, attention', lime: 'lime · 연두: fresh, new start, light energy',
  green: 'green · 초록: growth, calm, care, routine', teal: 'teal · 청록: balanced, clear, composed', cyan: 'cyan · 하늘: airy, open, light calm',
  blue: 'blue · 파랑: calm, distant, settled', indigo: 'indigo · 남색: deep, serious, heavy focus', violet: 'violet · 보라: reflective, ambiguous, introspective',
  magenta: 'magenta · 자홍: expressive, charged, intense want', pink: 'pink · 분홍: soft, tender, caring, rewarding',
};
const LIGHTNESS = [
  { label: 'deep', description: '짙은 색' }, { label: 'mid', description: '중간 밝기' }, { label: 'light', description: '밝은 색' }, { label: 'pale', description: '연한 파스텔' },
];
const VIVIDNESS = [
  { label: 'muted', description: '회색빛 차분한 색' }, { label: 'soft', description: '부드러운 색' }, { label: 'clear', description: '맑은 색' }, { label: 'vivid', description: '선명한 원색' },
];
/* Gradient look (body.look === 'gradient'): the task is drawn as a few soft ink dots, with no 3D object at all. Jev is asked about that
   picture directly, from the task alone; nothing of the shape model (base shapes, geometry, material) is sent or asked. */
const GRAD_ARR_Q = 'Gradient look. The task is drawn as a few soft ink dots on paper. Using only state.task (the task text, its type, the five felt values), which arrangement of dots carries this task best? Read each option as the kind of action it stands for.';
const GRAD_DOT_Q = 'Gradient look. Using only state.task, what should one ink dot look like?';
const GRAD_APART_Q = 'Gradient look. Using only state.task, how far apart should the dots sit? One clearly defined action is fused into one body; several separate things, or a task that is still raw and undefined, sit apart as separate drops.';
const GRAD_COLOURS_Q = 'Gradient look. Using only state.task, how far should the colours of the dots spread? A calm, single-minded task stays within one hue family; mixed feelings, many parts or high arousal call for hues further apart.';
/* Three more readings for the gradient look, each asked about the task itself and each tied to one control of the picture:
   flow (how much the dots bend and stream), link (how far separate dots melt into each other), haze (how far edges break into spray). */
const GRAD_FLOW_Q = 'Gradient look. Using only state.task, how open and drifting is this task? A fixed procedure with known steps stays still; exploring, writing, thinking something through or waiting on others drifts and streams.';
const GRAD_LINK_Q = 'Gradient look. Using only state.task, how much do the parts of this task hang on each other? Parts that can be done in any order stay apart; parts where one feeds the next, or that must be held in mind together, melt into each other.';
const GRAD_HAZE_Q = 'Gradient look. Using only state.task, how clearly is this task defined right now? A task with a concrete first move and a visible end has clean edges; one with no clear first move, an unknown size or an unclear end is hazy and sprayed out.';
const GRAD_FLOW = [
  { label: 'still', description: '정해진 순서대로 하는 일' }, { label: 'steady', description: '대체로 정해져 있음' }, { label: 'drifting', description: '하면서 방향이 바뀜' }, { label: 'streaming', description: '탐색하거나 흘러가는 일' },
];
const GRAD_LINK = [
  { label: 'apart', description: '따로 해도 되는 부분들' }, { label: 'touching', description: '조금 이어져 있음' }, { label: 'joined', description: '앞의 것이 뒤의 것으로 이어짐' }, { label: 'melted', description: '한꺼번에 붙들고 있어야 함' },
];
const GRAD_HAZE = [
  { label: 'clear', description: '첫 동작과 끝이 분명함' }, { label: 'mostly', description: '대체로 분명함' }, { label: 'hazy', description: '어디서 시작할지 흐릿함' }, { label: 'fog', description: '무엇인지조차 막막함' },
];
const GRAD_ARR = {
  core: 'core · 치우친 핵: one dense dot sitting off-centre inside a pale one, touching its edge; one clear thing that weighs on one side',
  nested: 'nested · 겹겹: dots inside dots, like rings; layered work that goes deeper step by step',
  tail: 'tail · 꼬리: a dot with a long trail behind it, as if moving; sending, leaving, going somewhere, a deadline rushing in',
  pill: 'pill · 알약: one straight capsule; the simplest single action, done in one go',
  flat: 'flat · 납작: a low, wide oval lying down; settled, heavy, long postponed',
  two: 'two · 두 점: two dots side by side, partly overlapping; two things or people joined, do this then that, or a task that is not yet one thing',
};
const GRAD_DOT = {
  round: 'round · 원: a plain round drop; whole, neutral, calm',
  oval: 'oval · 타원: a wide resting drop; settled, slow, heavy',
  drop: 'drop · 물방울: a teardrop with a pointed tail; flowing, on its way, wanted',
  square: 'square · 둥근 네모: a soft square; tidy, contained, a check-off item',
  triangle: 'triangle · 둥근 세모: a soft triangle; pointed, decisive, tense or urgent',
};
const GRAD_APART = [
  { label: 'fused', description: '한 덩어리로 겹쳐 있음' }, { label: 'close', description: '거의 붙어 있음' }, { label: 'loose', description: '조금씩 떨어져 있음' }, { label: 'separate', description: '따로 떨어진 방울들' },
];
const GRAD_COLOURS = [
  { label: 'one', description: '한 색 계열의 짙고 옅음' }, { label: 'near', description: '이웃한 색 두셋' }, { label: 'contrast', description: '대비되는 두 색' }, { label: 'many', description: '서로 먼 여러 색' },
];
const KINDS = { project: '프로젝트 (a multi-step project)', weekly: '주간 (weekly admin: mail, meetings, money, plans)', chores: '집안일 (household chores)', classes: '수업 (classes, coursework, study)' };
/* The person's own task types (the lab sends them: [{ id, name }], ids as matter-core TMTypes keeps them). A built-in one keeps its
   description above; a renamed or new one is described by the person's name for it. Fewer than two usable entries: the four above. */
function kindsOf(v) {
  if (!Array.isArray(v)) return null; const o = {};
  for (const k of v.slice(0, 8)) {
    if (!k || typeof k.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,30}$/.test(k.id) || o[k.id]) continue;
    const name = typeof k.name === 'string' ? k.name.replace(/[\u0000-\u001f<>`]/g, ' ').trim().slice(0, 12) : '';
    if (KINDS[k.id] && (!name || KINDS[k.id].startsWith(name + ' '))) o[k.id] = KINDS[k.id];
    else if (name) o[k.id] = `${name} (the person's own type of task)`;
  }
  return Object.keys(o).length >= 2 ? o : null;
}
/* The person's read of a task, guessed from the text alone before they correct it (Hesse 2026-12-09): type, felt burden, how long it
   feels it will take, how near the due is, whether it is a kind of thing they look forward to; plus the two finer felt values. */
const A_PRE = 'Task read. state.task.text is one line a person typed into an ADHD planner. Guess how a typical person would feel about THIS task before starting it; they will correct the guess. ';
const A_KIND_Q = A_PRE + 'Which type of task is it?';
const A_BURDEN_Q = A_PRE + 'How heavy does it feel to face (felt burden, not real effort)?';
const A_TIME_Q = A_PRE + 'How long does it feel it will take (the felt length, not a measured one)?';
const A_DUE_Q = A_PRE + 'How near is its due? Use any time words in the text (today, tomorrow, this week, a date, "someday"); with no time words, judge by what kind of task it is.';
const A_LIKE_Q = A_PRE + 'Is it a kind of thing people look forward to, or a kind they dislike and put off?';
const A_TENSE_Q = A_PRE + 'How tense does the body get thinking of it?';
const A_WHOLE_Q = A_PRE + 'How clearly is it one defined action?';
const A_BURDEN = [
  { label: 'feather', description: '거의 부담 없음 — 지나가다 할 수 있는 일' },
  { label: 'light', description: '가벼움' },
  { label: 'middling', description: '보통의 부담' },
  { label: 'heavy', description: '무거움 — 시작하려면 마음을 먹어야 함' },
  { label: 'boulder', description: '바위 같음 — 떠올리기만 해도 눌림' },
];
const A_TIME = [
  { label: 'moment', description: '10분쯤 — 전화 한 통, 답장 하나' },
  { label: 'short', description: '25분쯤' },
  { label: 'sitting', description: '45분쯤 — 한 번 앉아서 끝냄' },
  { label: 'long', description: '90분쯤' },
  { label: 'halfday', description: '반나절 이상, 또는 여러 날' },
];
const A_DUE = [
  { label: 'someday', description: '언젠가 — 기한이 없음' },
  { label: 'later', description: '이번 달 안쯤' },
  { label: 'week', description: '이번 주 안' },
  { label: 'soon', description: '내일이나 모레' },
  { label: 'today', description: '오늘, 지금' },
];
const A_LIKE = [
  { label: 'dreaded', description: '싫어하는 종류 — 피하고 미루게 됨' },
  { label: 'reluctant', description: '내키지 않음' },
  { label: 'neutral', description: '좋지도 싫지도 않음' },
  { label: 'pleasant', description: '할 만하고 약간 기대됨' },
  { label: 'eager', description: '좋아하는 종류 — 기대됨' },
];
const A_TENSE = [
  { label: 'calm', description: '평온' },
  { label: 'slight', description: '약간 신경 쓰임' },
  { label: 'tense', description: '긴장됨' },
  { label: 'breathless', description: '숨이 막힘' },
];
const A_WHOLE = [
  { label: 'raw', description: '막연함 — 무엇부터 할지 모름' },
  { label: 'loose', description: '여러 갈래가 섞여 있음' },
  { label: 'clear', description: '할 일이 대체로 보임' },
  { label: 'one', description: '또렷한 하나의 행동' },
];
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
    type: KINDS[t.kind] || (typeof t.kindLabel === 'string' && t.kindLabel.trim() ? `${t.kindLabel.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 12)} (the person's own category)` : null),
    felt_values_0_to_1: felt,
    felt_value_meaning: {
      weight: '무게 — how heavy it feels (0 feather … 1 boulder)',
      pull: '끌림 — how much the hand goes to it (0 avoided … 1 excited)',
      tension: '긴장 — how tense the body gets (0 calm … 1 breathless)',
      urgency: '급함 — how soon it is due (0 someday … 1 today)',
      cohesion: '하나됨 — how clearly it is one defined action (0 raw … 1 one finished action)',
    },
    local_task_shape_guess: local,
    ...feltVA(t.va),
  };
}
/* The task's own valence / arousal, as the person rated it in 형태 만들기 (0-1 each, either may be missing). */
function feltVA(v) {
  if (!v || typeof v !== 'object') return {};
  const o = {}, a = num(v.valence), b = num(v.arousal);
  if (a !== null) o.valence = a; if (b !== null) o.arousal = b;
  return Object.keys(o).length ? { task_valence_arousal_0_to_1: o, task_valence_arousal_meaning: { valence: 'how the task itself feels: unpleasant, dreaded (0) … pleasant, welcome (1)', arousal: 'how activating it is: drained, flat (0) … wired, on edge (1)' } } : {};
}
/* Optional list of shape ids the caller can draw (e.g. the planner's 2D icons); the task layer then only picks among these. */
const allowedOf = t => { const c = t && Array.isArray(t.choices) ? [...new Set(t.choices.filter(k => SHAPES[k]))] : []; return c.length >= 2 ? c : null; };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // GET /api/classify?check=1 asks about one fixed sample (a twisted pillar + a task) so the connection can be checked without the app;
  // ?check=task asks the same task alone (task-only mode, restricted to the planner's drawable shapes).
  const check = req.method === 'GET' && req.query && ['1', 'task', 'look', 'assess'].includes(req.query.check) ? req.query.check : null;
  if (req.method !== 'POST' && !check) { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST만 받아요.' }); }
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' }); } catch { return res.status(403).json({ error: '잘못된 요청이에요.' }); } }
  const sampleTask = { text: '꼬여 버린 계획 바로잡기', kind: 'project', mood: { weight: 0.7, pull: 0.3, tension: 0.7, urgency: 0.5, cohesion: 0.4 }, local: { twistbar: 0.5, knot: 0.3 } };
  let body = check === '1' ? { built_from: 'pillar', modifiers: { twist: 0.4, fold: 0 }, descriptor: { holes: 0, parts: 1, pca: [0.35, 0.33], radial: 0.2, compact: 1.4, normalEntropy: 0.6 }, local: { pillar: 0.7, twistbar: 0.2 }, task: sampleTask, colour: true, appearance: { material: 'pearl' } }
    : check === 'task' ? { task: { ...sampleTask, choices: ['capsule', 'arch', 'ring', 'coil', 'knot', 'link', 'peanut', 'cluster', 'ribbed', 'box', 'gem', 'cone', 'stack', 'twistbar', 'sparkle', 'burst', 'flower', 'frame', 'honeycomb'] } }
    : check === 'assess' ? { assess: true, task: { text: typeof req.query.text === 'string' && req.query.text.trim() ? req.query.text : '치과 예약 전화하기' } }
    : check === 'look' ? { look: 'gradient', task: { text: sampleTask.text, kind: sampleTask.kind, mood: sampleTask.mood }, colour: true }
    : req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: '형태 정보가 없어요.' });
  const plan = makePlan(body);
  if (!plan) return res.status(400).json({ error: '형태나 할 일 정보가 없어요.' });
  const cf = process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN;
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  const tried = [];
  /* A provider that rejects the layered request outright (400/413/422) is asked again with the shape layer only. */
  const fallbackPlan = plan.mode === 'layered' ? makePlan({ ...body, task: undefined, colour: false }) : null;
  const withFallback = ask => async (...a) => { let r = await ask(plan, ...a); if (!r.ok && fallbackPlan && [400, 413, 422].includes(r.status)) { const s = await ask(fallbackPlan, ...a); if (s.ok) { s.out.taskLayer = 'rejected'; r = s; } } return r; };
  const cfAsk = withFallback(askCloudflare), gwAsk = withFallback(askGateway);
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

/* Which questions to ask, on what state. */
function makePlan(b) {
  const plan = basePlan(b);
  if (plan && plan.state.task && b.colour === true) {
    plan.names = [...plan.names, 'colour_hue', 'colour_lightness', 'colour_vividness'];
    const mat = b.appearance && typeof b.appearance.material === 'string' ? b.appearance.material.replace(/[^a-z]/g, '').slice(0, 20) : '';
    if (mat && plan.state.object) plan.state.object.material = mat;
  }
  return plan;
}
function basePlan(b) {
  const task = buildTask(b.task), allowed = task ? allowedOf(b.task) : null;
  const hasDescriptor = b.descriptor && typeof b.descriptor === 'object', hasObject = hasDescriptor || SHAPES[b.built_from];
  if (task && b.assess === true) return task.text ? { mode: 'assess', state: { task: { text: task.text } }, names: ['a_kind', 'a_burden', 'a_time', 'a_due', 'a_like', 'a_tense', 'a_whole'], kinds: kindsOf(b.kinds) || KINDS } : null;
  if (task && b.look === 'gradient') { delete task.local_task_shape_guess; return { mode: 'look', look: 'gradient', state: { task }, names: ['grad_arrangement', 'grad_dot', 'grad_apart', 'grad_colours', 'grad_flow', 'grad_link', 'grad_haze'] }; }
  if (task && allowed) task.only_these_shapes = allowed;
  if (!task) return hasObject ? { mode: 'shape', state: { object: buildState(b) }, names: ['family', 'variation'] } : null;
  if (hasDescriptor) return { mode: 'layered', state: { object: buildState(b), task }, names: ['family', 'variation', 'task_shape', 'mood_strength', 'fit'], allowed };
  if (hasObject) {
    /* no 3D summary: the object is what it was built from plus what was moved */
    const { built_from, moved_from_base, symmetry_folds, flipped } = buildState(b);
    return { mode: 'task+fit', state: { object: { built_from, moved_from_base, symmetry_folds, flipped }, task }, names: ['task_shape', 'mood_strength', 'fit'], allowed, shapeChoice: built_from };
  }
  return { mode: 'task', state: { task }, names: ['task_shape', 'mood_strength'], allowed };
}

const FIT_Q_NO_GEOMETRY = 'Both layers together. state.object has no geometry summary: it is the base shape it was built from plus what was moved. Given what the task calls for (state.task), how well does that object carry this task and its felt mood?';
function questionList(plan) {
  const meaning = plan.allowed ? Object.fromEntries(plan.allowed.map(k => [k, TASK_MEANING[k]])) : TASK_MEANING;
  const Q = {
    family: { type: 'choice', instructions: FAMILY_Q, options: SHAPES },
    variation: { type: 'score', instructions: VARIATION_Q, levels: LEVELS },
    task_shape: { type: 'choice', instructions: TASK_SHAPE_Q, options: meaning },
    mood_strength: { type: 'score', instructions: STRENGTH_Q, levels: STRENGTH },
    fit: { type: 'score', instructions: plan.mode === 'task+fit' ? FIT_Q_NO_GEOMETRY : FIT_Q, levels: FIT },
    colour_hue: { type: 'choice', instructions: COLOUR_Q, options: HUES },
    colour_lightness: { type: 'score', instructions: LIGHT_Q, levels: LIGHTNESS },
    colour_vividness: { type: 'score', instructions: VIVID_Q, levels: VIVIDNESS },
    grad_arrangement: { type: 'choice', instructions: GRAD_ARR_Q, options: GRAD_ARR },
    grad_dot: { type: 'choice', instructions: GRAD_DOT_Q, options: GRAD_DOT },
    grad_apart: { type: 'score', instructions: GRAD_APART_Q, levels: GRAD_APART },
    grad_colours: { type: 'score', instructions: GRAD_COLOURS_Q, levels: GRAD_COLOURS },
    grad_flow: { type: 'score', instructions: GRAD_FLOW_Q, levels: GRAD_FLOW },
    grad_link: { type: 'score', instructions: GRAD_LINK_Q, levels: GRAD_LINK },
    grad_haze: { type: 'score', instructions: GRAD_HAZE_Q, levels: GRAD_HAZE },
    a_kind: { type: 'choice', instructions: A_KIND_Q, options: plan.kinds || KINDS },
    a_burden: { type: 'score', instructions: A_BURDEN_Q, levels: A_BURDEN },
    a_time: { type: 'score', instructions: A_TIME_Q, levels: A_TIME },
    a_due: { type: 'score', instructions: A_DUE_Q, levels: A_DUE },
    a_like: { type: 'score', instructions: A_LIKE_Q, levels: A_LIKE },
    a_tense: { type: 'score', instructions: A_TENSE_Q, levels: A_TENSE },
    a_whole: { type: 'score', instructions: A_WHOLE_Q, levels: A_WHOLE },
  };
  return plan.names.map(name => ({ name, ...Q[name] }));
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

/* Both providers answer { model, answers } (Cloudflare wraps it in result, sometimes twice); answers may be a list or a map.
   The shape layer must answer in the shape and layered modes, the task layer in the task modes; anything else missing is null. */
function parseAnswer(data, fallbackModel, via, plan) {
  let d = data; for (let i = 0; i < 3 && d && !d.answers && d.result; i++) d = d.result;
  if (!d || !d.answers) return null;
  const answers = Array.isArray(d.answers) ? d.answers : Object.entries(d.answers).map(([name, a]) => ({ name, ...a }));
  const get = n => answers.find(a => a.name === n);
  const out = { source: 'jev', via, model: d.model || fallbackModel, mode: plan.mode, choice: null, p: null, confidence: null, probs: [], variation: null, variationConfidence: null, task: null, fit: null, colour: null, look: null, assess: null };
  /* Task read: type + the felt values as steps of 0..1. Fewer than three answers is no answer. */
  if (plan.mode === 'assess') {
    const kd = get('a_kind'), step = (n, levels) => { const l = scoreLevel(get(n), levels); return l ? levels.indexOf(l) / (levels.length - 1) : null; };
    const KS = plan.kinds || KINDS, kp = Object.entries((kd && kd.probabilities) || {}).filter(([k]) => KS[k]).map(([k, v]) => [k, num(v) ?? 0]).sort((x, y) => y[1] - x[1]);
    const a = { kind: kd && KS[kd.choice] ? kd.choice : kp[0]?.[0] || null, kindProbs: kp.slice(0, 3), weight: step('a_burden', A_BURDEN), time: step('a_time', A_TIME), urgency: step('a_due', A_DUE), pull: step('a_like', A_LIKE), tension: step('a_tense', A_TENSE), cohesion: step('a_whole', A_WHOLE) };
    if (['weight', 'time', 'urgency', 'pull'].filter(k => a[k] !== null).length < 3) return null;
    out.assess = a; return out;
  }
  if (plan.names.includes('family')) {
    const fam = get('family') || {}, vari = get('variation');
    if (!SHAPES[fam.choice]) return null;
    const level = scoreLevel(vari, LEVELS);
    Object.assign(out, {
      choice: fam.choice, p: num(fam.probabilities?.[fam.choice]) ?? num(fam.confidence) ?? 0, confidence: num(fam.confidence),
      probs: Object.entries(fam.probabilities || {}).filter(([k]) => SHAPES[k]).map(([k, v]) => [k, num(v) ?? 0]).sort((a, b) => b[1] - a[1]).slice(0, 3),
      variation: level ? level.label : null, variationConfidence: vari ? num(vari.confidence) : null,
    });
  }
  /* Task layer and the joint fit. A missing task answer leaves the shape layer standing (layered mode) or fails (task modes). */
  const ok = k => SHAPES[k] && (!plan.allowed || plan.allowed.includes(k));
  const ts = get('task_shape'), st = get('mood_strength'), ft = get('fit');
  const all = ts ? Object.entries(ts.probabilities || {}).filter(([k]) => ok(k)).map(([k, v]) => [k, num(v) ?? 0]).sort((a, b) => b[1] - a[1]) : [];
  const choice = ts && ok(ts.choice) ? ts.choice : all[0]?.[0];
  if (choice) {
    const strength = scoreLevel(st, STRENGTH);
    out.task = {
      choice, p: num(ts.probabilities?.[choice]) ?? (choice === ts.choice ? num(ts.confidence) : null) ?? 0, confidence: num(ts.confidence), probs: all.slice(0, 3),
      strength: strength ? strength.label : null, strengthConfidence: st ? num(st.confidence) : null,
    };
    if (plan.names.includes('fit')) {
      /* agreement: how high the object's shape sits in the task layer's own ranking (1 = the task's first pick). */
      const shape = out.choice || plan.shapeChoice, top = all.length ? all[0][1] : 0, here = (all.find(([k]) => k === shape) || [0, 0])[1];
      const fl = scoreLevel(ft, FIT);
      out.fit = { level: fl ? fl.label : null, confidence: ft ? num(ft.confidence) : null, agreement: top > 0 ? Math.round((here / top) * 100) / 100 : null };
    }
  } else if (plan.mode === 'task' || plan.mode === 'task+fit') return null;
  /* Colour layer: a hue family plus two 4-step scores. Missing pieces stay null; the browser fills them from its own colour. */
  const ch = get('colour_hue');
  if (plan.names.includes('colour_hue') && ch && HUES[ch.choice]) {
    const lv = scoreLevel(get('colour_lightness'), LIGHTNESS), vv = scoreLevel(get('colour_vividness'), VIVIDNESS);
    out.colour = {
      hue: ch.choice, p: num(ch.probabilities?.[ch.choice]) ?? num(ch.confidence) ?? 0,
      probs: Object.entries(ch.probabilities || {}).filter(([k]) => HUES[k]).map(([k, v]) => [k, num(v) ?? 0]).sort((a, b) => b[1] - a[1]).slice(0, 3),
      lightness: lv ? lv.label : null, vividness: vv ? vv.label : null,
    };
  }
  /* Look layer: the picture's own parameters. Without an arrangement there is no answer. */
  if (plan.mode === 'look') {
    const ar = get('grad_arrangement'), dt = get('grad_dot');
    const top = (a, O) => Object.entries((a && a.probabilities) || {}).filter(([k]) => O[k]).map(([k, v]) => [k, num(v) ?? 0]).sort((x, y) => y[1] - x[1]);
    const arAll = top(ar, GRAD_ARR), comp = ar && GRAD_ARR[ar.choice] ? ar.choice : arAll[0]?.[0];
    if (!comp) return null;
    const dtAll = top(dt, GRAD_DOT), dot = dt && GRAD_DOT[dt.choice] ? dt.choice : dtAll[0]?.[0] || null;
    const step = (a, levels) => { const l = scoreLevel(a, levels); return l ? levels.indexOf(l) / (levels.length - 1) : null; };
    out.look = { id: plan.look, comp, compProbs: arAll.slice(0, 3), dot, dotProbs: dtAll.slice(0, 3), apart: step(get('grad_apart'), GRAD_APART), colours: step(get('grad_colours'), GRAD_COLOURS), flow: step(get('grad_flow'), GRAD_FLOW), link: step(get('grad_link'), GRAD_LINK), haze: step(get('grad_haze'), GRAD_HAZE) };
  }
  return out;
}
function scoreLevel(a, levels) {
  if (!a) return null;
  if (typeof a.score === 'number') return levels[Math.max(0, Math.min(levels.length - 1, Math.round(a.score)))];
  return levels.find(l => l.label === a.score || l.label === a.choice) || null;
}
const short = d => JSON.stringify(d?.errors?.[0]?.message || d?.error?.message || d?.error || d).slice(0, 220);

async function askCloudflare(plan, model) {
  const questions = Object.fromEntries(questionList(plan).map(q => [q.name, q.type === 'choice'
    ? { type: 'choice', instructions: q.instructions, criteria: { ...q.options } }
    : { type: 'score', instructions: q.instructions, criteria: q.levels.map(l => `${l.label}: ${l.description}`) }]));
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID)}/ai/run`;
  const r = await timed(url, { method: 'POST', headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, input: { state: plan.state, questions } }) });
  const out = r.okHttp ? parseAnswer(r.data, model, 'cloudflare', plan) : null;
  return out ? { ok: true, out } : { ok: false, status: r.okHttp ? 502 : r.status, detail: r.okHttp ? 'no usable answer' : short(r.data) };
}

async function askGateway(plan, token) {
  const payload = {
    model: MODEL, input: JSON.stringify(plan.state),
    questions: questionList(plan).map(q => q.type === 'choice'
      ? { type: 'choice', name: q.name, instructions: q.instructions, choices: Object.entries(q.options).map(([value, description]) => ({ value, description })) }
      : { type: 'score', name: q.name, instructions: q.instructions, levels: q.levels }),
    providerOptions: { gateway: { zeroDataRetention: true } },
  };
  const r = await timed(DECISIONS, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const out = r.okHttp ? parseAnswer(r.data, MODEL, 'vercel', plan) : null;
  return out ? { ok: true, out } : { ok: false, status: r.okHttp ? 502 : r.status, detail: r.okHttp ? 'no usable answer' : short(r.data) };
}

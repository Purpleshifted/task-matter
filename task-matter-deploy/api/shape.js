// Task Matter — read one task sentence and propose a full starting form (mood, geometry, shape axes, surface).
// The person fine-tunes afterwards. Same OIDC → AI Gateway path as api/tasks.js; structured output with enums + clamped numbers.

const MODEL = 'anthropic/claude-haiku-5.5';
// Used while the team has no AI Gateway credits (paid models answer 403 on the free tier). Reasoning is switched off so the answer fits the budget.
const FREE_MODEL = 'nvidia/nemotron-3.5-lightning-free';
const GATEWAY = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const PRIMS = ['blob', 'pebble', 'box', 'pillar', 'cone', 'ring', 'crystal', 'star', 'capsule', 'arch', 'coil', 'knot', 'link', 'peanut', 'cluster', 'ribbed', 'gem', 'stack', 'twistbar', 'sparkle', 'burst', 'flower', 'frame', 'honeycomb'];
const FOLDS = [0, 2, 3, 4, 5, 6, 8];
const MATERIALS = ['plastic', 'flock', 'pearl', 'cobalt', 'chrome', 'obsidian', 'ceramic', 'glass', 'frost', 'jelly', 'velvet', 'fur', 'moss', 'thorn'];
const CORES = ['none', 'glow', 'beads', 'knot'];
const PATTERNS = ['gradient', 'patches', 'solid', 'stripes', 'dots', 'grid', 'fractal'];
const KINDS = ['project', 'weekly', 'chores', 'classes'];
const KIND_WORDS = { project: '프로젝트(한 번 해내는 작업·과제)', weekly: '주간(연락·일정·정산처럼 돌아오는 일)', chores: '집안일', classes: '수업·공부' };
/* the person's own task types, as the lab sends them ([{ id, name }], matter-core TMTypes ids); fewer than two: the four built-in ones */
function kindsOf(v) {
  if (!Array.isArray(v)) return null; const o = [];
  for (const k of v.slice(0, 8)) {
    if (!k || typeof k.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,30}$/.test(k.id) || o.some(x => x.id === k.id)) continue;
    const name = typeof k.name === 'string' ? k.name.replace(/[\u0000-\u001f<>`'"]/g, ' ').trim().slice(0, 12) : '';
    if (name || KIND_WORDS[k.id]) o.push({ id: k.id, words: KIND_WORDS[k.id] && (!name || KIND_WORDS[k.id].startsWith(name)) ? KIND_WORDS[k.id] : name });
  }
  return o.length >= 2 ? o : null;
}
const NUM = { type: 'number' };
const obj = (keys, extra = {}) => ({ type: 'object', additionalProperties: false, required: Object.keys({ ...Object.fromEntries(keys.map(k => [k, 1])), ...extra }), properties: { ...Object.fromEntries(keys.map(k => [k, NUM])), ...extra } });

const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['assess', 'mood', 'axes', 'geo', 'look', 'reason'],
  properties: {
    // the person's own read of the task, guessed first and corrected by them: its type and how long it feels it will take (the felt burden, how near the due is and whether they look forward to it are mood.weight / urgency / pull)
    assess: { type: 'object', additionalProperties: false, required: ['kind', 'time'], properties: { kind: { type: 'string', enum: KINDS }, time: NUM } },
    mood: obj(['weight', 'pull', 'tension', 'urgency', 'cohesion']),
    axes: obj(['angularity', 'regularity', 'entanglement', 'porosity', 'texture']),
    geo: obj(['twist', 'taper', 'stretch', 'facet', 'pa', 'pb'], { prim: { type: 'string', enum: PRIMS }, fold: { type: 'integer', enum: FOLDS }, flip: { type: 'boolean' } }),
    look: { type: 'object', additionalProperties: false, required: ['material', 'core', 'pattern', 'blur'], properties: { material: { type: 'string', enum: MATERIALS }, core: { type: 'string', enum: CORES }, pattern: { type: 'string', enum: PATTERNS }, blur: { type: 'number' } } },
    reason: { type: 'string' },
  },
};

const SYSTEM = `너는 ADHD 플래너 'Task Matter'의 형태 설계자야. 사용자가 적은 할일 한 줄을 보고, 보통 사람이 그 일을 떠올릴 때 느낄 법한 마음과 그에 맞는 3D 추상 형태를 숫자로 제안한다. 사용자는 나중에 직접 미세 조정한다.

모든 숫자는 0~1.
[평가] 이 사람이 이 일을 주관적으로 어떻게 느낄지의 추측이다. 사람이 보고 고친다.
 kind 유형: project 프로젝트(한 번 해내는 작업·과제) / weekly 주간(연락·일정·정산처럼 돌아오는 일) / chores 집안일 / classes 수업·공부
 time 걸릴 것 같은 시간(0 10분쯤 · 0.3 25분쯤 · 0.5 45분쯤 · 0.7 90분쯤 · 1 반나절 이상. 실제 소요가 아니라 떠올렸을 때 걸릴 것 같은 느낌)
[마음] weight 주관적으로 느끼는 부담감(0 깃털~1 바위) · pull 기대(싫어하는 종류의 일이면 0에 가깝게, 좋아하고 기대되는 종류면 1에 가깝게) · tension 긴장(0 평온~1 숨 막힘) · urgency 듀가 임박한 정도(0 언젠가~1 오늘. 문장에 시점이 없으면 0.3 근처) · cohesion 하나됨(0 막연함~1 또렷한 하나의 행동)
[형태 축] angularity 각짐 · regularity 규칙성 · entanglement 얽힘(여러 사람·조건이 엮일수록) · porosity 빈 공간(모르는 것·빠진 정보가 많을수록) · texture 표면 결(손볼 디테일이 많을수록)
[기하] prim 기본 도형 (pa·pb는 도형 고유값 0~1):
 관: capsule 알약(곧은 한 동작; pa 길이, pb 굵기) / arch 아치(들렀다 오는 일; pa 다리 길이, pb 끝 공) / ring 고리(반복·루틴) / coil 스프링(되풀이해 쌓는 일; pa 감김 수, pb 굵기) / knot 매듭(얽힌 일; pa 굵기) / link 사슬(두 일이 이어진; pa 겹침, pb 굵기)
 덩이: peanut 땅콩(두 단계; pa 간격, pb 아래 크기) / cluster 뭉치(자잘한 여러 개; pa 퍼짐, pb 녹아 붙음) / ribbed 주름구(차근차근 반복; pa 홈 수, pb 홈 깊이) / blob 막연·말랑 / pebble 오래 묵은·가라앉은
 면: box 정리·반듯 / gem 결정·확정(pa 면 수 4→20, pb 모서리 둥글기) / cone 하나에 집중 / stack 차곡차곡(pa 장수, pb 두께) / twistbar 버티는·꼬인 부담(pa 각 수, pb 비틂) / pillar 꾸준함 / crystal 결정
 방사: sparkle 반짝 별(좋은 일·보상; pa 평면→입체, pb 뾰족함) / burst 성게(사방에서 오는 압박; pa 가시 수, pb 가시 길이) / flower 꽃(관계·돌봄; pa 꽃잎 수, pb 두께) / star 여러 갈래
 틀: frame 큐브 틀(뼈대·계획; pb 살 두께) / honeycomb 벌집(칸 나눠 하는 일; pa 칸 수, pb 벽 두께)
fold 회전 대칭 0,2,3,4,5,6,8 (정돈되고 긍정적일수록 4~6) · flip 위아래 뒤집기(뿔을 아래로 향하게 하면 위협감) · twist 비틀림(애쓰는 느낌) · taper 0.5 고름, 0에 가까우면 아래로 뾰족(위협·부담), 1에 가까우면 위로 솟음(기대) · stretch 0.5 기본, 작으면 납작, 크면 길쭉 · facet 면 깎기(딱딱·날 선 느낌)
[겉·속] material: plastic 깔끔한 반무광(기본, 형태가 잘 읽힘) / flock 보드라운 무광 / pearl·cobalt·jelly 광택=끌림 / fur·velvet 부드러움=편안 / moss 오래 방치 / thorn 거칠고 손대기 어려움 / obsidian·chrome 단단·경직 / ceramic 담담 / glass·frost 투명=속이 보이는 일
core: none, glow 작은 동기, beads 작은 마음 여럿, knot 속이 얽힘 · pattern: gradient 기본, fractal 편안, stripes 긴장, grid 체계, dots 산만, patches 들쭉날쭉, solid 단순 · blur 경계 번짐(0 또렷~1 흐릿): 무엇을 할지 아직 막연하거나 알아보기·고민·구상 단계면 0.4~0.7, 구체적인 한 동작이면 0

연구 경향을 따른다: 편안하고 끌리는 일은 둥글고(곡선) 대칭적이며 밝고 부드러운 재질, 긴장·회피되는 일은 각지고 복잡하며 아래로 뾰족하고 거친·단단한 재질, 무거운 일은 낮고 넓게. 극단값만 쓰지 말고 문장에 근거한 만큼만 움직여.
reason에는 왜 이렇게 만들었는지 40자 이내 한 문장.`;

const clamp01 = v => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);

function clean(raw, ids = KINDS) {
  const m = raw.mood || {}, a = raw.axes || {}, g = raw.geo || {}, l = raw.look || {};
  const s = raw.assess || {};
  return {
    // null when the model left it out (the free model has no strict schema): the page then guesses from keywords
    assess: { kind: ids.includes(s.kind) ? s.kind : null, time: typeof s.time === 'number' && Number.isFinite(s.time) ? Math.min(1, Math.max(0, s.time)) : null },
    mood: Object.fromEntries(['weight', 'pull', 'tension', 'urgency', 'cohesion'].map(k => [k, clamp01(m[k])])),
    axes: Object.fromEntries(['angularity', 'regularity', 'entanglement', 'porosity', 'texture'].map(k => [k, clamp01(a[k])])),
    geo: { prim: oneOf(g.prim, PRIMS, 'blob'), fold: oneOf(Math.round(g.fold), FOLDS, 0), flip: !!g.flip, twist: clamp01(g.twist), taper: clamp01(g.taper), stretch: clamp01(g.stretch), facet: clamp01(g.facet), pa: clamp01(g.pa ?? 0.5), pb: clamp01(g.pb ?? 0.5) },
    look: { material: oneOf(l.material, MATERIALS, 'pearl'), core: oneOf(l.core, CORES, 'none'), pattern: oneOf(l.pattern, PATTERNS, 'gradient'), blur: typeof l.blur === 'number' && Number.isFinite(l.blur) ? Math.min(1, Math.max(0, l.blur)) : 0 },
    reason: typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 80) : '',
  };
}

function parse(content, ids) {
  let text = String(content || '').trim();
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s >= 0 && e > s) text = text.slice(s, e + 1);
  return clean(JSON.parse(text), ids);
}

async function callGateway(token, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const r = await fetch(GATEWAY, { method: 'POST', signal: controller.signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await r.json().catch(() => ({}));
    return { r, data, model: payload.model };
  } finally { clearTimeout(timer); }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // GET /api/shape?check=1 asks about one fixed sample task, so the connection to the model can be checked without the lab page.
  const check = req.method === 'GET' && req.query && req.query.check === '1';
  if (req.method !== 'POST' && !check) { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST만 받아요.' }); }
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' }); } catch { return res.status(403).json({ error: '잘못된 요청이에요.' }); } }
  let body = check ? { task: '치과 예약 전화하기' } : req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const task = body && typeof body.task === 'string' ? body.task.replace(/[\u0000-\u001f<>`]/g, ' ').trim().slice(0, 80) : '';
  if (task.length < 2) return res.status(400).json({ error: '할일을 두 글자 이상 적어 주세요.' });
  /* The person's own tuned records for similar tasks: taste hints, validated and rebuilt as plain text (never passed through raw). */
  const exs = Array.isArray(body.examples) ? body.examples.slice(0, 3).filter(e => e && typeof e.task === 'string').map(e => {
    const n = v => typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(1, Math.max(0, v)) * 100) / 100 : 0.5, m = e.mood || {};
    const NAMES = { kind: '유형', weight: '부담감', time: '걸릴 시간', urgency: '듀 임박', pull: '기대' }, own = Array.isArray(e.touched) ? e.touched.filter(k => NAMES[k]).map(k => NAMES[k]) : [];
    return `- '${e.task.replace(/[\u0000-\u001f<>`'"]/g, ' ').trim().slice(0, 60)}' → prim ${oneOf(e.prim, PRIMS, 'blob')} (pa ${n(e.pa)}, pb ${n(e.pb)}), material ${oneOf(e.material, MATERIALS, 'pearl')}, pattern ${oneOf(e.pattern, PATTERNS, 'gradient')}, ${typeof e.kind === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,30}$/.test(e.kind) ? `유형 ${e.kind}, ` : ''}부담감 ${n(m.weight)} 기대 ${n(m.pull)} 긴장 ${n(m.tension)} 듀 임박 ${n(m.urgency)} 하나됨 ${n(m.cohesion)}${typeof m.time === 'number' ? ` 걸릴 시간 ${n(m.time)}` : ''}${own.length ? ` (이 사람이 직접 고친 값: ${own.join(', ')})` : ''}`;
  }) : [];
  const taste = exs.length ? `\n이 사람이 비슷한 일을 직접 다듬어 저장한 결과(취향과 이 사람의 기준 참고. 직접 고친 값은 이 사람의 기준이니 더 무겁게 따르고, 그대로 베끼지 말고 이번 일에 맞게 응용):\n${exs.join('\n')}` : '';
  /* the person's own task types: the model picks among them; the four built-in ones otherwise */
  const own = kindsOf(body.kinds), ids = own ? own.map(k => k.id) : KINDS;
  const system = own ? SYSTEM.replace(/ kind 유형: [^\n]*/, ' kind 유형 (이 사람이 직접 정한 유형 중 하나): ' + own.map(k => `${k.id} ${k.words}`).join(' / ')) : SYSTEM;
  const schema = own ? { ...SCHEMA, properties: { ...SCHEMA.properties, assess: { ...SCHEMA.properties.assess, properties: { ...SCHEMA.properties.assess.properties, kind: { type: 'string', enum: ids } } } } } : SCHEMA;
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) return res.status(503).json({ error: 'AI Gateway 인증 정보가 없어요.' });

  let lastContent = null;
  try {
    const payload = {
        model: MODEL, max_tokens: 700, temperature: 0.4,
        messages: [{ role: 'system', content: system }, { role: 'user', content: `할일: ${task}${taste}\n이 형태의 JSON으로만 답해. <...> 자리는 이 할일에 맞게 네가 정한 값으로 바꾼다(숫자는 0~1 소수, 예시 숫자를 그대로 두지 말 것): {"assess":{"kind":"<${ids.join('|')}>","time":<숫자>},"mood":{"weight":<숫자>,"pull":<숫자>,"tension":<숫자>,"urgency":<숫자>,"cohesion":<숫자>},"axes":{"angularity":<숫자>,"regularity":<숫자>,"entanglement":<숫자>,"porosity":<숫자>,"texture":<숫자>},"geo":{"prim":"<기본 도형 이름>","fold":<0|2|3|4|5|6|8>,"flip":<true|false>,"twist":<숫자>,"taper":<숫자>,"stretch":<숫자>,"facet":<숫자>,"pa":<숫자>,"pb":<숫자>},"look":{"material":"<재질 이름>","core":"<none|glow|beads|knot>","pattern":"<무늬 이름>","blur":<숫자>},"reason":"<40자 이내 한 문장>"}` }],
        response_format: { type: 'json_schema', json_schema: { name: 'task_form', strict: true, schema } },
      };
    let { r, data, model } = await callGateway(token, payload);
    if (r.status === 403 && /free tier/i.test(JSON.stringify(data))) {
      // No credits yet: retry on the free model with a plain JSON request (strict schemas aren't supported there).
      ({ r, data, model } = await callGateway(token, { ...payload, model: FREE_MODEL, max_tokens: 1200, reasoning_effort: 'none', response_format: { type: 'json_object' } }));
    }
    if (!r.ok) {
      console.error('gateway error', r.status, JSON.stringify(data).slice(0, 400));
      return res.status(502).json({ error: r.status === 401 ? 'AI Gateway 인증에 실패했어요.' : r.status === 402 || r.status === 403 ? 'AI Gateway 크레딧이 부족해요.' : 'LLM 응답 오류 (' + r.status + ')' });
    }
    lastContent = data.choices?.[0]?.message?.content;
    return res.status(200).json({ ...parse(data.choices?.[0]?.message?.content, ids), model });
  } catch (error) {
    console.error('shape handler', error);
    const debug = process.env.VERCEL_ENV !== 'production' ? { detail: String(error && error.message), content: typeof lastContent === 'string' ? lastContent.slice(0, 400) : lastContent } : {};
    return res.status(502).json({ error: error.name === 'AbortError' ? '응답이 늦어 중단했어요.' : '모양을 만들지 못했어요.', ...debug });
  }
}

export { clean, parse };

// Task Matter — generate single-action tasks that fit the current felt + shape values.
// Calls Vercel AI Gateway with the deployment's OIDC token (no API key stored). Input is structured numbers/enums only,
// plus an optional ≤40-char "area"; the prompt is built here so the endpoint can't be used as a general chatbot.

const MODEL = 'anthropic/claude-haiku-5.5';
// Used while the team has no AI Gateway credits (paid models answer 403 on the free tier). Reasoning is switched off so the answer fits the budget.
const FREE_MODEL = 'nvidia/nemotron-3.5-lightning-free';
const GATEWAY = 'https://ai-gateway.vercel.sh/v1/chat/completions';

const MOOD = {
  weight: ['깃털처럼 가벼운', '종이컵 정도로 가벼운', '책가방 정도로 묵직한', '이삿짐처럼 무거운', '바위처럼 무거운'],
  pull: ['피하고 싶은', '시큰둥한', '그럭저럭인', '궁금한', '설레는'],
  tension: ['평온한', '살짝 신경 쓰이는', '두근거리는', '조마조마한', '숨 막히는'],
  urgency: ['언젠가 해도 되는', '이번 달 안의', '이번 주 안의', '내일까지인', '오늘 해야 하는'],
  cohesion: ['아직 날것인', '조금 다듬어진', '윤곽이 잡힌', '거의 하나로 정리된', '완결된 하나인'],
};
const SHAPE = {
  angularity: ['아주 둥근', '둥근 편인', '중간 정도 각진', '꽤 각진', '날카롭게 각진'],
  regularity: ['아주 불규칙한', '불규칙한 편인', '중간 정도 규칙적인', '꽤 균일한', '아주 균일하고 대칭적인'],
  entanglement: ['단순한 경로의', '조금 엮인', '중간 정도 얽힌', '꽤 얽힌', '복잡하게 얽힌'],
  porosity: ['꽉 막힌', '빈틈이 조금 있는', '구멍이 군데군데 있는', '구멍이 많은', '구멍과 통로투성이인'],
  texture: ['매끈한', '결이 조금 있는', '결이 보이는', '주름진', '요철이 두드러진'],
};
const PRIMS = { blob: '말랑한 덩어리', pebble: '납작한 조약돌', box: '반듯한 상자', pillar: '곧은 기둥', cone: '뾰족한 뿔', ring: '가운데가 빈 고리', crystal: '단단한 결정', star: '여러 방향으로 뻗은 별' };
const MATERIALS = { plastic: '반무광 플라스틱', flock: '플로킹', pearl: '진주광', cobalt: '코발트 유광', chrome: '거울 금속', obsidian: '흑요석', ceramic: '무광 안료', glass: '컬러 유리', frost: '서리 유리', jelly: '말랑 젤리', velvet: '벨벳', fur: '보송보송한 털', moss: '이끼', thorn: '가시' };
const CORES = { none: '비어 있음', glow: '작은 불씨', seed: '단단한 씨앗', beads: '여러 알갱이', knot: '엉킨 실타래' };

const level = v => Math.min(4, Math.floor(clamp01(v) * 5));
function clamp01(v) { return typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5; }
const pick = (obj, key, fallback) => (Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : fallback);

function describe(body) {
  const mood = body.mood || {}, axes = body.axes || {}, geo = body.geo || {}, look = body.appearance || {};
  const felt = Object.entries(MOOD).map(([k, words]) => words[level(mood[k])]);
  const shape = Object.entries(SHAPE).map(([k, words]) => words[level(axes[k])]);
  const extras = [];
  if (typeof geo.fold === 'number' && geo.fold >= 2) extras.push(`${Math.round(geo.fold)}겹 대칭`);
  if (geo.flip) extras.push('위아래가 뒤집힌');
  if (typeof geo.taper === 'number') { if (geo.taper < 0.4) extras.push('아래로 뾰족한'); else if (geo.taper > 0.6) extras.push('위로 솟는'); }
  if (typeof geo.twist === 'number' && geo.twist > 0.3) extras.push('비틀린');
  return [
    `마음: ${felt.join(', ')} 일`,
    `형태: ${pick(PRIMS, geo.prim, '덩어리')} 바탕, ${shape.join(', ')}${extras.length ? ', ' + extras.join(', ') : ''}`,
    `겉: ${pick(MATERIALS, look.material, '진주광')}, 속: ${pick(CORES, look.core, '비어 있음')}`,
  ].join('\n');
}

const SYSTEM = `너는 ADHD 플래너의 할일 작성 도우미야. 사용자가 고른 '마음의 느낌'과 '추상 형태'에 어울리는 할일을 만든다.
규칙:
- 각 할일은 더 나눌 수 없는 하나의 구체적 행동이다. 5~30분 안에 끝나고, 시작 지점이 분명해야 한다.
- 한국어 동사형으로 끝내고 6~22자로 쓴다. 예: "답장 첫 문장 쓰기", "물 한 잔 마시기".
- 마음의 무게·끌림·긴장·급함·하나됨 수준이 실제로 그렇게 느껴질 만한 일을 고른다. 형태와 재질은 은유로만 참고한다.
- 서로 다른 생활 장면에서 고르고, 겹치지 않게 한다. 위험하거나 의료·법률 판단이 필요한 일은 피한다.
- why에는 이 느낌과 어울리는 이유를 22자 이내 한 줄로 쓴다.`;

const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['tasks'],
  properties: { tasks: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['task', 'why'], properties: { task: { type: 'string' }, why: { type: 'string' } } } } },
};

function parseTasks(content) {
  let text = String(content || '').trim();
  const start = text.indexOf('{'), end = text.lastIndexOf('}');
  if (start >= 0 && end > start) text = text.slice(start, end + 1);
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data.tasks;
  if (!Array.isArray(list)) throw new Error('bad shape');
  return list
    .filter(t => t && typeof t.task === 'string' && t.task.trim())
    .map(t => ({ task: t.task.trim().slice(0, 40), why: typeof t.why === 'string' ? t.why.trim().slice(0, 60) : '' }));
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
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST만 받아요.' }); }
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' }); } catch { return res.status(403).json({ error: '잘못된 요청이에요.' }); } }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: '요청 내용이 비어 있어요.' });
  if (JSON.stringify(body).length > 4000) return res.status(413).json({ error: '요청이 너무 커요.' });

  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) return res.status(503).json({ error: 'AI Gateway 인증 정보가 없어요.' });

  const count = Math.min(8, Math.max(3, Math.round(Number(body.count) || 6)));
  const area = typeof body.area === 'string' ? body.area.replace(/[\u0000-\u001f<>`]/g, '').trim().slice(0, 40) : '';
  const user = `${describe(body)}\n${area ? `영역: ${area}\n` : ''}위 느낌과 형태에 어울리는 할일 ${count}개를 JSON {"tasks":[{"task","why"}]}로만 답해.`;

  let lastContent = null;
  try {
    const payload = {
        model: MODEL, max_tokens: 900, temperature: 0.9,
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
        response_format: { type: 'json_schema', json_schema: { name: 'task_list', strict: true, schema: SCHEMA } },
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
    const tasks = parseTasks(data.choices?.[0]?.message?.content).slice(0, count);
    if (!tasks.length) return res.status(502).json({ error: '할일을 만들지 못했어요. 다시 시도해 주세요.' });
    return res.status(200).json({ tasks, model });
  } catch (error) {
    console.error('tasks handler', error);
    const debug = process.env.VERCEL_ENV !== 'production' ? { detail: String(error && error.message), content: typeof lastContent === 'string' ? lastContent.slice(0, 400) : lastContent } : {};
    return res.status(502).json({ error: error.name === 'AbortError' ? '응답이 늦어 중단했어요.' : '할일을 만들지 못했어요.', ...debug });
  }
}

export { describe, parseTasks };

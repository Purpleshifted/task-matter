// Task Matter — "which base shape is this, and how far has it moved?" asked to Jev (TypeSafe AI) through AI Gateway.
// Jev returns calibrated choices and scores instead of prose, the same way a climbing caller names a hold ("pinch — a wide pinch").
// The browser sends the shape's invariant summary, the shape it was built from, what was moved, and its own nearest-prototype
// probabilities as evidence. Same OIDC → AI Gateway path as the other functions; the browser falls back to its local answer on any error.

const DECISIONS = 'https://ai-gateway.vercel.sh/v1/decisions';
const MODEL = 'typesafe-ai/jev';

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

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // GET /api/classify?check=1 asks Jev about one fixed sample (a twisted pillar) so the connection can be checked without the app.
  const check = req.method === 'GET' && req.query && req.query.check === '1';
  if (req.method !== 'POST' && !check) { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST만 받아요.' }); }
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: '다른 사이트에서는 쓸 수 없어요.' }); } catch { return res.status(403).json({ error: '잘못된 요청이에요.' }); } }
  let body = check ? { built_from: 'pillar', modifiers: { twist: 0.4, fold: 0 }, descriptor: { holes: 0, parts: 1, pca: [0.35, 0.33], radial: 0.2, compact: 1.4, normalEntropy: 0.6 }, local: { pillar: 0.7, twistbar: 0.2 } } : req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: '형태 정보가 없어요.' });
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) return res.status(503).json({ error: 'AI Gateway 인증 정보가 없어요.' });

  const payload = {
    model: MODEL,
    input: JSON.stringify(buildState(body)),
    questions: [
      { type: 'choice', name: 'family', instructions: 'Looking at the geometry summary, the shape it was built from, what was moved, and the nearest-prototype probabilities, which base shape does this object now read as?', choices: Object.entries(SHAPES).map(([value, description]) => ({ value, description })) },
      { type: 'score', name: 'variation', instructions: 'How far has this object moved away from the plain base shape it was built from?', levels: LEVELS },
    ],
    providerOptions: { gateway: { zeroDataRetention: true } },
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch(DECISIONS, { method: 'POST', signal: controller.signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const detail = (check || process.env.VERCEL_ENV !== 'production') ? ` ${JSON.stringify(data).slice(0, 300)}` : '';
      return res.status(502).json({ error: `Jev 응답 오류 ${r.status}${detail}` });
    }
    const answers = Array.isArray(data.answers) ? data.answers : Object.entries(data.answers || {}).map(([name, a]) => ({ name, ...a }));
    const fam = answers.find(a => a.name === 'family') || {}, vari = answers.find(a => a.name === 'variation') || {};
    if (!SHAPES[fam.choice]) return res.status(502).json({ error: 'Jev가 도형을 고르지 않았어요.' });
    const probs = Object.entries(fam.probabilities || {}).filter(([k]) => SHAPES[k]).map(([k, v]) => [k, num(v) ?? 0]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const level = typeof vari.score === 'number' ? LEVELS[Math.max(0, Math.min(3, Math.round(vari.score)))] : LEVELS.find(l => l.label === vari.score || l.label === vari.choice);
    return res.status(200).json({
      source: 'jev', model: data.model || MODEL,
      choice: fam.choice, p: num(fam.probabilities?.[fam.choice]) ?? num(fam.confidence) ?? 0, confidence: num(fam.confidence),
      probs, variation: level ? level.label : null, variationConfidence: num(vari.confidence),
    });
  } catch (error) {
    return res.status(504).json({ error: error.name === 'AbortError' ? 'Jev 응답이 늦어요.' : 'Jev에 연결하지 못했어요.' });
  } finally { clearTimeout(timer); }
}

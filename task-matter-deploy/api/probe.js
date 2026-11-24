// Temporary: compare free-tier models on the real shape prompt (verification only; branch will be deleted).
const MODELS = ['nvidia/nemotron-3.5-lightning-free', 'reflection/beam-free', 'recursive/flint-v1.0'];
export default async function handler(req, res) {
  const token = req.headers['x-vercel-oidc-token'];
  const sys = '너는 할일을 3D 형태 값으로 바꾸는 도우미야. 모든 숫자는 0~1. JSON만 답해: {"mood":{"weight","pull","tension","urgency","cohesion"},"prim":"blob|pebble|box|pillar|cone|ring|crystal|star","material":"pearl|fur|thorn|obsidian|ceramic","reason":"40자 이내 한국어","tasks":["같은 느낌의 한국어 할일 3개, 동사형"]}';
  const out = {};
  await Promise.all(MODELS.map(async m => {
    const t0 = Date.now();
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m, max_tokens: 500, temperature: 0.4, messages: [{ role: 'system', content: sys }, { role: 'user', content: '할일: 교수님께 늦은 과제 사과 메일 보내기' }], response_format: { type: 'json_object' } }) });
      const d = await r.json().catch(() => ({}));
      out[m] = { status: r.status, ms: Date.now() - t0, content: (d.choices?.[0]?.message?.content || JSON.stringify(d).slice(0, 300)).slice(0, 700) };
    } catch (e) { out[m] = { error: String(e) }; }
  }));
  res.status(200).json(out);
}

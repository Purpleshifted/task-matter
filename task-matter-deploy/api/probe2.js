// Temporary: find free-model settings that leave room for the answer (verification only).
import fs from 'node:fs';
export default async function handler(req, res) {
  const token = req.headers['x-vercel-oidc-token'];
  const src = fs.readFileSync(new URL('./shape.js', import.meta.url), 'utf8');
  const SYSTEM = src.split('const SYSTEM = `')[1].split('`;')[0];
  const variants = { low: { reasoning_effort: 'low', max_tokens: 4000 }, none: { reasoning_effort: 'none', max_tokens: 2000 }, big: { max_tokens: 9000 } };
  const out = {};
  await Promise.all(Object.entries(variants).map(async ([k, v]) => {
    const t0 = Date.now();
    const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'nvidia/nemotron-3.5-lightning-free', temperature: 0.4, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: '할일: 교수님께 늦은 과제 사과 메일 보내기\n이 형태의 JSON으로만 답해: {"mood":{"weight":0.0,"pull":0.0,"tension":0.0,"urgency":0.0,"cohesion":0.0},"axes":{"angularity":0.0,"regularity":0.0,"entanglement":0.0,"porosity":0.0,"texture":0.0},"geo":{"prim":"blob","fold":0,"flip":false,"twist":0.0,"taper":0.5,"stretch":0.5,"facet":0.0},"look":{"material":"pearl","core":"none","pattern":"gradient"},"reason":""}' }], ...v }) });
    const d = await r.json().catch(() => ({}));
    const c = d.choices?.[0];
    out[k] = { status: r.status, ms: Date.now() - t0, finish: c?.finish_reason, usage: d.usage, content: (c?.message?.content || JSON.stringify(d.error || '')).slice(0, 500), reasoningLen: (c?.message?.reasoning || '').length };
  }));
  res.status(200).json(out);
}

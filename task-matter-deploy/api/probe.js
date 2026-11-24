// Temporary: show AI Gateway's raw response for the OIDC token (verification only; branch will be deleted).
export default async function handler(req, res) {
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || '';
  let claims = null;
  try { claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()); } catch {}
  const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'anthropic/claude-haiku-5.5', max_tokens: 20, messages: [{ role: 'user', content: '안녕이라고만 답해' }] }) });
  const text = await r.text();
  res.status(200).json({ status: r.status, body: text.slice(0, 600), claims: claims && { iss: claims.iss, aud: claims.aud, owner: claims.owner, project: claims.project, environment: claims.environment, exp: claims.exp } });
}

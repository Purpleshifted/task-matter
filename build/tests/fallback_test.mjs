// Paid model answers 403 "free tier" -> handler retries on the free model and still returns a clean result.
for (const [file, body, content] of [
  ['/home/claude/deploy/api/shape.js', { task: '교수님께 사과 메일 보내기' }, '{"mood":{"weight":0.7,"pull":0.2,"tension":0.8,"urgency":0.7,"cohesion":0.6},"axes":{"angularity":0.6,"regularity":0.5,"entanglement":0.1,"porosity":0.1,"texture":0.3},"geo":{"prim":"cone","fold":0,"flip":true,"twist":0.2,"taper":0.3,"stretch":0.5,"facet":0.2},"look":{"material":"obsidian","core":"none","pattern":"stripes"},"reason":"무거운 사과"}'],
  ['/home/claude/deploy/api/tasks.js', { mood: {}, axes: {} }, '{"tasks":[{"task":"사과 첫 문장 쓰기","why":"짧게 시작"}]}']]) {
  const h = (await import(file)).default; const calls = [];
  globalThis.fetch = async (u, init) => { const b = JSON.parse(init.body); calls.push(b.model + ' ' + (b.response_format?.type)); return calls.length === 1 ? { ok: false, status: 403, json: async () => ({ error: { message: 'Free tier users do not have access to this model.' } }) } : { ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) }; };
  const res = { code: 0, setHeader() {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  await h({ method: 'POST', headers: { host: 'x', 'x-vercel-oidc-token': 't' }, body }, res);
  console.log(file.split('/').pop(), res.code, calls.join(' -> '), JSON.stringify(res.body).slice(0, 160));
}

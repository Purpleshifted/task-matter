import http from 'node:http'; import fs from 'node:fs';
const tasks = (await import('/home/claude/deploy/api/tasks.js')).default;
const shape = (await import('/home/claude/deploy/api/shape.js')).default;
const FAKE_SHAPE = { mood: { weight: .8, pull: .15, tension: .8, urgency: .85, cohesion: .7 }, axes: { angularity: .7, regularity: .7, entanglement: .1, porosity: .05, texture: .3 }, geo: { prim: 'cone', fold: 0, flip: true, twist: .3, taper: .3, stretch: .45, facet: .2 }, look: { material: 'obsidian', core: 'none', pattern: 'stripes' }, reason: '무겁고 급한데 피하고 싶은 연락이라 아래로 뾰족하게' };
globalThis.fetch = async (u, init) => { const b = JSON.parse(init.body); const isShape = b.messages[1].content.startsWith('할일:'); return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(isShape ? FAKE_SHAPE : { tasks: [{ task: '보고서 마지막 문단 고치기', why: '급하지만 끝이 보이는 일' }] }) } }] }) }; };
http.createServer(async (req, res) => {
  const route = req.url.startsWith('/api/tasks') ? tasks : req.url.startsWith('/api/shape') ? shape : null;
  if (route) { let raw = ''; for await (const c of req) raw += c; const r = { setHeader: (k, v) => res.setHeader(k, v), status(c) { res.statusCode = c; return this; }, json(b) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(b)); } }; req.body = raw ? JSON.parse(raw) : null; req.headers['x-vercel-oidc-token'] = 'local'; return route(req, r); }
  res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(fs.readFileSync('/home/claude/deploy/index.html'));
}).listen(4173, () => console.log('listening'));

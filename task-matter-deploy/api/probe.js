// Temporary: run the real handlers through AI Gateway with GET (verification only; branch will be deleted).
import shape from './shape.js';
import tasks from './tasks.js';
const run = (handler, body, headers) => new Promise(resolve => {
  const t0 = Date.now();
  const res = { code: 200, setHeader() {}, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, ms: Date.now() - t0, body: b }); return this; } };
  handler({ method: 'POST', headers, body }, res);
});
export default async function handler(req, res) {
  const headers = { host: req.headers.host, 'x-vercel-oidc-token': req.headers['x-vercel-oidc-token'] };
  const [a, b] = await Promise.all([
    run(shape, { task: '교수님께 늦은 과제 사과 메일 보내기' }, headers),
    run(tasks, { mood: { weight: .8, pull: .15, tension: .8, urgency: .85, cohesion: .7 }, axes: { angularity: .7, regularity: .6, entanglement: .1, porosity: .05, texture: .3 }, geo: { prim: 'cone', flip: true, taper: .3 }, appearance: { material: 'obsidian', core: 'none' }, area: '대학원', count: 4 }, headers),
  ]);
  res.status(200).json({ shape: a, tasks: b });
}

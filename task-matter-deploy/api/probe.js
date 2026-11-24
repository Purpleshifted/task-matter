// Temporary: exercise api/shape and api/tasks through the real AI Gateway path with GET, for verification only.
import shape from './shape.js';
import tasks from './tasks.js';
const run = (handler, body, headers) => new Promise(resolve => {
  const res = { code: 200, setHeader() {}, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); return this; } };
  handler({ method: 'POST', headers, body }, res);
});
export default async function handler(req, res) {
  const headers = { host: req.headers.host, 'x-vercel-oidc-token': req.headers['x-vercel-oidc-token'] };
  const a = await run(shape, { task: '교수님께 늦은 과제 사과 메일 보내기' }, headers);
  const b = await run(tasks, { mood: a.body.mood || {}, axes: a.body.axes || {}, geo: a.body.geo || {}, appearance: a.body.look || {}, area: '대학원', count: 4 }, headers);
  res.status(200).json({ oidc: !!headers['x-vercel-oidc-token'], shape: a, tasks: b });
}

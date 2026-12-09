// Lab records → account: run from a copy of task-matter-deploy/api with stub @neondatabase/serverless (neon = () => tagged fn calling globalThis.__sql) and @clerk/backend (verifyToken) packages beside it.
process.env.DATABASE_URL = 'postgres://x'; process.env.CLERK_SECRET_KEY = 'sk';
const rec = (await import('./api/records.js')), plan = (await import('./api/planner.js')).default, lab = await import('./api/_lib/lab.js');
const log = []; let taskRows = [], planRow = [], recCount = 0;
globalThis.__sql = async (q, v) => { log.push([q.slice(0, 70), v]);
  if (/^SELECT count\(\*\)::int AS n FROM tm_records/.test(q)) return [{ n: recCount }];
  if (/^SELECT count\(\*\)::int AS m FROM tm_tasks/.test(q)) return [{ m: taskRows.length }];
  if (/^SELECT count\(\*\)::int AS n FROM tm_tasks/.test(q)) return [{ n: taskRows.length }];
  if (/^SELECT state->'axes'/.test(q)) return planRow;
  if (/^UPDATE tm_tasks SET data = \(data/.test(q)) { const hit = taskRows.filter(t => t.data.from === v[2]); for (const t of hit) { for (const k of ['twist','yaw','pitch','roll','hex','hex2']) delete t.data[k]; Object.assign(t.data, JSON.parse(v[0])); } return hit.map(t => ({ id: t.id })); }
  if (/^INSERT INTO tm_tasks/.test(q)) { const i = taskRows.findIndex(t => t.id === v[1]); const row = { id: v[1], at: v[2], data: JSON.parse(v[3]) }; if (i >= 0) taskRows[i] = row; else taskRows.push(row); return []; }
  if (/^SELECT prefs FROM tm_planner/.test(q)) return [{ prefs: { kit: 'gloss', shapes: { weekly: 'gem' } } }];
  if (/^INSERT INTO tm_planner \(user_id, prefs/.test(q)) { globalThis.__prefs = JSON.parse(v[1]); return []; }
  return []; };
const mkRes = () => ({ code: 0, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; }, end() {} });
const req = (method, body, query = {}, tok = 'good') => ({ method, body, query, headers: { host: 'x', authorization: 'Bearer ' + tok } });
const final = { mood: { weight: .92, pull: .1, tension: .3, urgency: .9, cohesion: .6, time: .9 }, axes: { angularity: .18, regularity: .9 }, geo: { prim: 'gem', stretch: .314, taper: .3, facet: .432, pa: .4 }, appearance: { material: 'pearl', color: '#AABBCC', pattern: 'gradient', size: 1.16, gradDots: [{ x: 1 }], background: 'dark' } };
const R = { id: 'abc123', task: '주간 회고 쓰기', kind: 'weekly', at: 1000, base: final, final, family: { name: '깎인 다면체', choice: 'gem', p: .59 }, axis: { kind: 'weekly', base: 'gem', picked: true, kept: true, deform: { stretch: .314, taper: .3, facet: .432, size: 1.16 } }, touched: { weight: true, time: false, bogus1: true }, thumb: 'data:image/jpeg;base64,AAAA' };
let r;
r = mkRes(); await rec.default(req('POST', { record: R }, {}, 'bad'), r); console.log('bad token', r.code);
r = mkRes(); await rec.default(req('POST', { record: R }), r); console.log('first save', r.code, JSON.stringify(r.body), 'tasks', taskRows.length);
console.log(' task', JSON.stringify(taskRows[0]));
// the person works on it in the app, then saves the record again in the lab
Object.assign(taskRows[0].data, { status: 'done', starts: 3, name: '회고', yaw: .4 });
r = mkRes(); await rec.default(req('POST', { record: { ...R, at: 2000, final: { ...final, geo: { ...final.geo, prim: 'box' } }, axis: { ...R.axis, base: 'box' } } }), r);
console.log('second save', r.code, JSON.stringify(r.body), 'tasks', taskRows.length, JSON.stringify({ status: taskRows[0].data.status, starts: taskRows[0].data.starts, name: taskRows[0].data.name, yaw: taskRows[0].data.yaw, prim: taskRows[0].data.lab.geo.prim, base: taskRows[0].data.lab.axis.base, shape: taskRows[0].data.shape }));
// a task /tasks made from another record (random id) is refreshed, not doubled
taskRows.push({ id: 'zz9', at: 5, data: { name: 'x', from: 'rec2', status: 'open' } });
r = mkRes(); await rec.default(req('POST', { record: { ...R, id: 'rec2', task: '빨래 개기', kind: 'classes' } }), r); console.log('existing task', JSON.stringify(r.body), 'tasks', taskRows.length, taskRows[1].id, !!taskRows[1].data.lab);
// a type the person does not use goes to their first; custom plan
planRow = [{ axes: ['study', 'weekly'], custom: { study: { ko: '공부', h: 28 } }, pal: 'pastel' }];
r = mkRes(); await rec.default(req('POST', { record: { ...R, id: 'rec3', task: '논문 읽기', kind: 'project' } }), r); console.log('custom plan', taskRows[2].id, taskRows[2].data.axis, taskRows[2].data.col);
r = mkRes(); await rec.default(req('POST', { record: { id: 'x', task: 'a' } }), r); console.log('bad record', r.code);
r = mkRes(); await rec.default(req('POST', { record: R }, {}, 'good'), Object.assign(r, {})); 
r = mkRes(); await rec.default({ ...req('POST', { record: R }), headers: { host: 'x', origin: 'https://evil.example', authorization: 'Bearer good' } }, r); console.log('cross origin', r.code);
// the task round-trips through /api/planner (as /tasks and /planner post it) with the axis info intact
const before = taskRows.length; r = mkRes(); await plan(req('POST', { task: { ...taskRows[0].data, id: taskRows[0].id, at: 3000 } }), r);
console.log('planner post', r.code, JSON.stringify(taskRows[0].data.lab.axis), 'gradDots kept?', 'gradDots' in taskRows[0].data.lab.appearance, 'size', taskRows[0].data.lab.appearance.size, 'rows', taskRows.length === before);
r = mkRes(); await plan(req('POST', { prefs: { shapes: { weekly: 'gem', project: 'cone', 'bad key': 'box', chores: 'blob' } } }), r); console.log('prefs', r.code, JSON.stringify(globalThis.__prefs));
r = mkRes(); await plan(req('GET', null, { prefs: '1' }), r); console.log('get prefs', r.code, JSON.stringify(r.body));
console.log('colours', ['project', 'weekly', 'chores', 'classes'].map(k => lab.axisColour(k, null, 'vivid')).join(','));

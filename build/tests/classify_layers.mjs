// Layered Jev judgement (/api/classify): request shape, answer parsing, shape-only fallback, ?check=1. Fake providers, no network.
// node build/tests/classify_layers.mjs ./task-matter-deploy/api/classify.js
import assert from 'node:assert/strict';
import path from 'node:path';
const { default: handler } = await import(path.resolve(process.argv[2] || 'task-matter-deploy/api/classify.js'));
let calls = [], reply = null;
globalThis.fetch = async (url, init) => { const body = JSON.parse(init.body); calls.push({ url, body }); return reply(url, body); };
const json = (status, data) => ({ ok: status < 300, status, json: async () => data });
function run(reqBody, { method = 'POST', query = {} } = {}) {
  return new Promise(resolve => {
    const res = { headers: {}, code: 200, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(d) { resolve({ code: this.code, data: d }); } };
    handler({ method, query, headers: { host: 'x' }, body: reqBody }, res);
  });
}
const shapeBody = { built_from: 'knot', modifiers: { twist: 0.1 }, descriptor: { holes: 1, parts: 1, pca: [0.9, 0.3] }, local: { knot: 0.7, ring: 0.2 } };
const taskBody = { ...shapeBody, task: { text: '  얽힌 일정 하나   풀기 ', kind: 'weekly', mood: { weight: 0.6, pull: 0.3, tension: 0.8, urgency: 0.4, cohesion: 0.3 }, local: { knot: 0.6, coil: 0.2 } } };
const cfAnswers = (withTask, withColour) => ({ result: { result: { model: '@cf/cloudflare/clef-flash', answers: {
  family: { choice: 'knot', confidence: 0.8, probabilities: { knot: 0.72, ring: 0.2, link: 0.08 } },
  variation: { score: 2, confidence: 0.6 },
  ...(withColour ? { colour_hue: { choice: 'coral', probabilities: { coral: 0.6, orange: 0.3 } }, colour_lightness: { score: 2 }, colour_vividness: { score: 'vivid' } } : {}),
  ...(withTask ? { task_shape: { choice: 'knot', confidence: 0.7, probabilities: { knot: 0.55, twistbar: 0.3, coil: 0.15 } }, mood_strength: { score: 3, confidence: 0.6 }, fit: { score: 'good', confidence: 0.5 } } : {}),
} } } });

process.env.CLOUDFLARE_ACCOUNT_ID = 'acc'; process.env.CLOUDFLARE_API_TOKEN = 'tok'; delete process.env.AI_GATEWAY_API_KEY;

// 1. layered request to Cloudflare: both layers in state, five questions, text tidied
calls = []; reply = (u, b) => json(200, cfAnswers(true));
let r = await run(taskBody);
assert.equal(r.code, 200);
const sent = calls[0].body.input;
assert.deepEqual(Object.keys(sent.questions), ['family', 'variation', 'task_shape', 'mood_strength', 'fit']);
assert.equal(sent.state.object.built_from, 'knot');
assert.equal(sent.state.task.text, '얽힌 일정 하나 풀기');
assert.match(sent.state.task.type, /^주간/);
assert.equal(sent.state.task.felt_values_0_to_1.tension, 0.8);
assert.equal(r.data.choice, 'knot'); assert.equal(r.data.variation, 'clear');
assert.equal(r.data.task.choice, 'knot'); assert.equal(r.data.task.strength, 'strong');
assert.equal(r.data.fit.level, 'good'); assert.equal(r.data.fit.agreement, 1);
console.log('layered cloudflare ok:', JSON.stringify({ task: r.data.task, fit: r.data.fit }));

// 2. old shape-only body still works: two questions, task null
calls = []; reply = () => json(200, cfAnswers(false));
r = await run(shapeBody);
assert.deepEqual(Object.keys(calls[0].body.input.questions), ['family', 'variation']);
assert.equal(r.data.task, null); assert.equal(r.data.choice, 'knot');
console.log('shape-only ok');

// 3. model answers shape only even when asked both → shape layer stands, task null
calls = []; reply = () => json(200, cfAnswers(false));
r = await run(taskBody); assert.equal(r.code, 200); assert.equal(r.data.task, null);
console.log('partial answer ok');

// 4. provider rejects the layered request with 400 → asked again shape-only
calls = []; reply = (u, b) => b.input.state.task ? json(400, { errors: [{ message: 'too many questions' }] }) : json(200, cfAnswers(false));
r = await run(taskBody); assert.equal(r.code, 200); assert.equal(r.data.taskLayer, 'rejected'); assert.equal(calls.length, 2);
console.log('layered-rejected fallback ok');

// 5. fallback chain: jev 402 → clef ok
calls = []; reply = (u, b) => b.model === 'typesafe/jev' ? json(402, { errors: [{ message: 'credits' }] }) : json(200, cfAnswers(true));
r = await run(taskBody); assert.equal(r.code, 200); assert.deepEqual(calls.map(c => c.body.model), ['typesafe/jev', '@cf/cloudflare/clef-flash']);
console.log('jev→clef chain ok');

// 6. gateway path: list-shaped questions with levels
delete process.env.CLOUDFLARE_ACCOUNT_ID; process.env.AI_GATEWAY_API_KEY = 'k';
calls = []; reply = () => json(200, { model: 'typesafe-ai/jev', answers: [
  { name: 'family', choice: 'ring', probabilities: { ring: 0.6, knot: 0.4 } }, { name: 'variation', score: 0 },
  { name: 'task_shape', choice: 'knot', probabilities: { knot: 0.5, ring: 0.25 } }, { name: 'mood_strength', score: 1 }, { name: 'fit', score: 1 }] });
r = await run(taskBody);
assert.deepEqual(calls[0].body.questions.map(q => q.name), ['family', 'variation', 'task_shape', 'mood_strength', 'fit']);
assert.equal(typeof calls[0].body.input, 'string'); assert.ok(JSON.parse(calls[0].body.input).task);
assert.equal(r.data.fit.agreement, 0.5); assert.equal(r.data.fit.level, 'loose'); assert.equal(r.data.task.strength, 'light');
console.log('gateway ok');

// 7. ?check=1 sends a layered sample
calls = []; reply = () => json(200, cfAnswers(true));
r = await run(undefined, { method: 'GET', query: { check: '1' } });
assert.equal(r.code, 200); assert.ok(JSON.parse(calls[0].body.input).task.text);
console.log('check=1 ok');
// 8. task-only mode with a drawable-shape list: two questions, criteria restricted, an off-list choice is replaced by the best allowed one
process.env.CLOUDFLARE_ACCOUNT_ID = 'acc';
const choices = ['capsule', 'coil', 'knot', 'ring'];
calls = []; reply = () => json(200, { result: { model: 'clef-flash', answers: {
  task_shape: { choice: 'twistbar', probabilities: { twistbar: 0.5, knot: 0.3, coil: 0.2 } }, mood_strength: { score: 2 } } } });
r = await run({ task: { ...taskBody.task, kind: null, choices } });
assert.equal(r.code, 200);
const q8 = calls[0].body.input.questions;
assert.deepEqual(Object.keys(q8), ['task_shape', 'mood_strength']);
assert.deepEqual(Object.keys(q8.task_shape.criteria), choices);
assert.equal(calls[0].body.input.state.object, undefined);
assert.equal(calls[0].body.input.state.task.type, null);
assert.equal(r.data.mode, 'task'); assert.equal(r.data.choice, null);
assert.equal(r.data.task.choice, 'knot'); assert.deepEqual(r.data.task.probs.map(x => x[0]), ['knot', 'coil']); assert.equal(r.data.task.strength, 'clear'); assert.equal(r.data.fit, null);
console.log('task-only ok:', JSON.stringify(r.data.task));

// 9. task-only with no task answer → provider counted as failed (next one tried), never a shape answer
calls = []; reply = (u, b) => json(200, { result: { answers: { family: { choice: 'knot' } } } });
r = await run({ task: taskBody.task }); assert.equal(r.code, 502);
console.log('task-only without answer → 502 ok');

// 10. task+fit: built_from + modifiers, no descriptor → task questions + fit, no family; agreement against built_from
calls = []; reply = () => json(200, { result: { answers: {
  task_shape: { choice: 'knot', probabilities: { knot: 0.6, coil: 0.3 } }, mood_strength: { score: 1 }, fit: { score: 2 } } } });
r = await run({ built_from: 'coil', modifiers: { twist: 0.2 }, task: { ...taskBody.task, choices } });
assert.deepEqual(Object.keys(calls[0].body.input.questions), ['task_shape', 'mood_strength', 'fit']);
assert.equal(calls[0].body.input.state.object.built_from, 'coil'); assert.equal(calls[0].body.input.state.object.geometry, undefined);
assert.equal(r.data.mode, 'task+fit'); assert.equal(r.data.fit.level, 'good'); assert.equal(r.data.fit.agreement, 0.5);
console.log('task+fit ok:', JSON.stringify(r.data.fit));

// 11. ?check=task
calls = []; reply = () => json(200, { result: { answers: { task_shape: { choice: 'knot', probabilities: { knot: 0.6 } }, mood_strength: { score: 2 } } } });
r = await run(undefined, { method: 'GET', query: { check: 'task' } });
assert.equal(r.code, 200); assert.equal(r.data.mode, 'task'); assert.equal(Object.keys(calls[0].body.input.questions.task_shape.criteria).length, 19);
console.log('check=task ok');

// 12. nothing to judge → 400
r = await run({ foo: 1 }); assert.equal(r.code, 400);
console.log('ALL OK');

// 13. colour layer (opt-in): three more questions, material and check-in affect in state, answer parsed
calls = []; reply = () => json(200, cfAnswers(true, true));
r = await run({ ...taskBody, colour: true, appearance: { material: 'pearl' }, task: { ...taskBody.task, affect: { a: 30, b: 80, f: 20 } } });
assert.deepEqual(Object.keys(calls[0].body.input.questions), ['family', 'variation', 'task_shape', 'mood_strength', 'fit', 'colour_hue', 'colour_lightness', 'colour_vividness']);
assert.equal(calls[0].body.input.state.object.material, 'pearl');
assert.equal(Object.keys(calls[0].body.input.state.task.checkin_affect_today).length, 3);
assert.deepEqual(r.data.colour, { hue: 'coral', p: 0.6, probs: [['coral', 0.6], ['orange', 0.3]], lightness: 'light', vividness: 'vivid' });
// without colour:true nothing changes; task-only + colour works too
calls = []; reply = () => json(200, cfAnswers(true, true)); r = await run(taskBody); assert.equal(Object.keys(calls[0].body.input.questions).length, 5); assert.equal(r.data.colour, null);
calls = []; r = await run({ task: taskBody.task, colour: true }); assert.deepEqual(Object.keys(calls[0].body.input.questions), ['task_shape', 'mood_strength', 'colour_hue', 'colour_lightness', 'colour_vividness']); assert.equal(r.data.colour.hue, 'coral');
console.log('colour layer ok');
console.log('ALL OK (colour)');

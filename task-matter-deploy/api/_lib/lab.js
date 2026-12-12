// Shapes made in the lab, as the account keeps them.
//   cleanLab   the values a task carries so the app and the device draw it exactly as it was made
//              (four flat groups + `axis`: the base shape the person picked for that task type and how the values bent it)
//   labPatch   the task fields a lab record sets (same reading as /tasks 랩에서 만든 모양)
//   labTask    a new task for a record that has none yet
// The base shape per task type is the top-level information; the model's reading and the bend sit under it.
export const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
export const SHAPE_IDS = ['capsule','arch','ring','coil','knot','link','peanut','cluster','ribbed','box','gem','cone','stack','twistbar','sparkle','burst','flower','frame','honeycomb'];
export const SURFS = ['plastic', 'flock', 'pearl', 'cobalt', 'chrome', 'obsidian', 'ceramic', 'glass', 'frost', 'jelly', 'velvet', 'fur', 'moss', 'thorn'];
/* the unit shapes a person can pick for a task type in the lab (six since 2026-12-10); the rest are earlier picks, still accepted */
export const BASE_SHAPES = ['blob', 'box', 'pillar', 'disc', 'ring', 'capsule', 'gem', 'stack', 'flower', 'frame', 'coil', 'pebble', 'arch', 'knot', 'link', 'peanut', 'cluster', 'star', 'ribbed'];
export const HEX = /^#[0-9a-fA-F]{6}$/;
const LAB_KEY = /^[a-z][A-Za-z0-9]{0,23}$/, LAB_TOK = /^[#A-Za-z0-9_-]{0,24}$/;
export function cleanGroup(g, strings) {
  if (!isObj(g)) return {}; const o = {};
  for (const [k, v] of Object.entries(g).slice(0, 48)) {
    if (!LAB_KEY.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) o[k] = Math.max(-8, Math.min(8, Math.round(v * 1e4) / 1e4));
    else if (typeof v === 'boolean') o[k] = v;
    else if (v === null) o[k] = null;
    else if (strings && typeof v === 'string' && LAB_TOK.test(v)) o[k] = v;
  }
  return o;
}
/* { kind, base, picked, kept, deform:{stretch,taper,facet,bulge,lean,dent,bump,size} } from the lab, or the flat form a task already carries */
export function cleanAxis(a) {
  if (!isObj(a) || !BASE_SHAPES.includes(a.base)) return null;
  const d = isObj(a.deform) ? a.deform : a, o = { base: a.base, picked: a.picked === true, kept: a.kept !== false };
  if (typeof a.kind === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,30}$/.test(a.kind)) o.kind = a.kind;
  for (const k of ['stretch', 'taper', 'facet', 'bulge', 'lean', 'dent', 'bump', 'pa', 'fuse', 'size']) if (Number.isFinite(d[k])) o[k] = Math.max(0, Math.min(2, Math.round(d[k] * 1e3) / 1e3));
  if (Number.isFinite(d.count)) o.count = Math.max(1, Math.min(6, Math.round(d.count)));
  if (Number.isFinite(d.arrange)) o.arrange = Math.max(0, Math.min(6, Math.round(d.arrange)));
  return o;
}
/* the shape layer of a record, kept apart from its feelings (mood): { own: [factor ids the person set by hand], v: { factor: value } }.
   Factors not in own follow the person's table (prefs.map) from the feelings wherever the record is drawn. */
const FACTORS = { count: [1, 6], arrange: [0, 6], fuse: [0, 1], stretch: [0, 1], bulge: [0, 1], lean: [0, 1], bump: [0, 1], size: [.5, 1.5] };
const FEELS = ['weight', 'time', 'urgency', 'pull', 'tension', 'cohesion'];
export function cleanShape(s) {
  if (!isObj(s)) return null; const v = {};
  for (const [k, [a, b]] of Object.entries(FACTORS)) if (isObj(s.v) && Number.isFinite(s.v[k])) v[k] = Math.max(a, Math.min(b, Math.round(s.v[k] * 1e3) / 1e3));
  const own = Array.isArray(s.own) ? [...new Set(s.own.filter(k => typeof k === 'string' && k in FACTORS && k in v))] : [];
  return Object.keys(v).length ? { own, v } : null;
}
/* the person's table from feelings to shape factors: { at, rows: { factor: { from: feeling | null, in: [a, b], out: [a, b] } } } */
export function cleanMap(m) {
  if (!isObj(m) || !isObj(m.rows)) return null; const rows = {};
  const pair = (p, a, b) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) ? p.map(n => Math.max(a, Math.min(b, Math.round(n * 1e3) / 1e3))) : null;
  for (const [k, [a, b]] of Object.entries(FACTORS)) {
    const r = m.rows[k]; if (k === 'arrange' || !isObj(r)) continue;
    const inn = pair(r.in, 0, 1), out = pair(r.out, a, b); if (!inn || !out) continue;
    rows[k] = { from: FEELS.includes(r.from) ? r.from : null, in: inn, out };
  }
  return Object.keys(rows).length ? { at: Number.isFinite(m.at) ? Math.floor(m.at) : Date.now(), rows } : null;
}
export function cleanLab(l) {
  if (!isObj(l) || !isObj(l.geo) || typeof l.geo.prim !== 'string' || !/^[a-z]{2,16}$/.test(l.geo.prim)) return null;
  const axis = cleanAxis(l.axis), shape = cleanShape(l.shape);
  return { mood: cleanGroup(l.mood, false), axes: cleanGroup(l.axes, false), geo: cleanGroup(l.geo, true), appearance: cleanGroup(l.appearance, true), ...(axis ? { axis } : {}), ...(shape ? { shape } : {}) };
}

const LAB_NEAR = { blob: 'cluster', pebble: 'capsule', pillar: 'capsule', crystal: 'gem', star: 'sparkle', disc: 'stack' };
const step5 = v => Math.max(0, Math.min(4, Math.round((Number.isFinite(v) ? v : .5) * 4)));
const unit = v => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : .5;
export function labPatch(r) {
  const f = r.final, g = f.geo || {}, m = f.mood || {}, ap = f.appearance || {};
  const lab = cleanLab({ ...f, axis: r.axis, shape: r.shape }); if (!lab) return null;
  const shape = SHAPE_IDS.includes(g.prim) ? g.prim : SHAPE_IDS.includes(r.family?.choice) ? r.family.choice : (LAB_NEAR[g.prim] || 'peanut');
  return {
    mins: Number.isFinite(m.time) ? [10, 25, 45, 90, 180][Math.min(4, Math.max(0, Math.floor(m.time * 5)))] : 25, shape, pa: unit(g.pa), pb: unit(g.pb),
    bend: 0, taper: 0, tflip: false, ratio: .5, facet: 0, trans: 0, rough: null, core: 'none', surf: SURFS.includes(ap.material) ? ap.material : 'none', grow: .5,
    ...(HEX.test(ap.color || '') ? { hex: ap.color.toLowerCase() } : {}), ...(HEX.test(ap.color2 || '') ? { hex2: ap.color2.toLowerCase() } : {}),
    mind: { w: step5(m.weight), a: step5(m.pull), t: step5(m.tension), u: step5(m.urgency), o: step5(m.cohesion) }, lab, from: r.id,
  };
}
/* the task type's colour in the app's palette: the swatch nearest the type's hue (same rule as /tasks axCol) */
const PAL = {
  vivid: ['#3D5BD9', '#2BB3E0', '#2FC49E', '#F08A24', '#E0457B', '#8A5CF0', '#B9CE2E', '#E5533D', '#F2C230', '#3A3F4C'],
  pastel: ['#8FA2E8', '#93D3EA', '#93DDC6', '#F4BE8A', '#EE9FBB', '#BCA6F2', '#D6E28C', '#EE9F92', '#F5DB8E', '#9CA1AE'],
};
const HUES = { project: 224, weekly: 28, chores: 162, classes: 322 };
/* the task types, as matter-core's TMTypes keeps them (build/parts/task-blob.js): always the three axes project, weekly, chores
   (renamable), each with the person's own groups of similar tasks inside: { at, list: [{ id, name?, h, subs: [{ id, name }] }] }.
   Anything else from an older list (수업, a type a person made) becomes a group of the same name inside 프로젝트. */
const TYPE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,30}$/, FIXED = ['project', 'weekly', 'chores'], SUB_MAX = 6, OLD = { classes: '수업' };
const typeText = s => typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 12) : '';
function cleanSubs(v) {
  const o = []; if (!Array.isArray(v)) return o;
  for (const x of v) { if (!isObj(x) || !TYPE_ID.test(x.id || '') || o.some(y => y.id === x.id)) continue; const name = typeText(x.name); if (name) o.push({ id: x.id, name }); if (o.length >= SUB_MAX) break; }
  return o;
}
export function cleanTypes(v) {
  if (!isObj(v) || !Array.isArray(v.list)) return null;
  const by = {}, extra = [];
  for (const x of v.list) {
    if (!isObj(x) || typeof x.id !== 'string' || !TYPE_ID.test(x.id)) continue;
    if (FIXED.includes(x.id)) { if (!by[x.id]) by[x.id] = x; }
    else if (x.off !== true && !extra.some(y => y.id === x.id)) { const name = typeText(x.name) || OLD[x.id] || ''; if (name) extra.push({ id: x.id, name }); }
  }
  const list = FIXED.map(id => { const x = by[id] || {}, name = typeText(x.name); return { id, ...(name ? { name } : {}), h: Number.isFinite(x.h) ? ((Math.round(x.h) % 360) + 360) % 360 : HUES[id], subs: cleanSubs(x.subs) }; });
  for (const e of extra) if (list[0].subs.length < SUB_MAX && !list[0].subs.some(s => s.id === e.id)) list[0].subs.push(e);
  return { at: Number.isFinite(v.at) ? Math.max(0, Math.floor(v.at)) : 0, list };
}
/* where a record or task sits: its axis (one of the three) and its group there. A kind from before that is now a group puts it in that group. */
export function placeOf(kind, sub, types) {
  const t = cleanTypes(types), list = t ? t.list : FIXED.map(id => ({ id, subs: [] }));
  const owner = id => list.find(x => x.subs.some(s => s.id === id));
  if (FIXED.includes(kind)) { const x = list.find(y => y.id === kind); return { axis: kind, proj: sub && x.subs.some(s => s.id === sub) ? sub : null }; }
  const k = kind && owner(kind); if (k) return { axis: k.id, proj: kind };
  const s = sub && owner(sub); if (s) return { axis: s.id, proj: sub };
  return { axis: 'project', proj: null };
}
const rgbOf = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
function hueRgb(h) { // HSL(h, .72, .5)
  const s = .72, l = .5, a = s * Math.min(l, 1 - l), f = n => { const k = (n + (((h % 360) + 360) % 360) / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
}
export function axisColour(axis, plan, pal) {
  const own = Array.isArray(plan?.types?.list) ? plan.types.list.find(x => x && x.id === axis) : null;
  const h = Number.isFinite(own?.h) ? own.h : HUES[axis] ?? (Number.isFinite(plan?.custom?.[axis]?.h) ? plan.custom[axis].h : 0), A = hueRgb(h), P = PAL[pal] || PAL.vivid;
  let best = 0, bd = 1e9; P.forEach((c, i) => { const d = rgbOf(c).reduce((t, v, j) => t + (v - A[j]) ** 2, 0); if (d < bd) { bd = d; best = i; } }); return best;
}
/* plan.types = the person's axes and groups (prefs.types, see cleanTypes): the record goes to its axis and group (placeOf) */
export function labTask(r, plan, pal) {
  const patch = labPatch(r); if (!patch) return null;
  const { axis, proj } = placeOf(r.kind, r.sub, plan?.types);
  return { name: r.task.trim().slice(0, 80), axis, ...(proj ? { proj } : {}), col: axisColour(axis, plan, pal), fix: { bend: 0 }, status: 'open', doneAt: null, starts: 0, last: null, ...patch };
}

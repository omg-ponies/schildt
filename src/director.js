// Chooses which world a visitor is in, for how long, and how they get to the next one.
import { TRANSITIONS } from './transitions.js';

// The host page loads this file with a stamp that changes every ten minutes, and the stamp is
// handed on to the list of worlds and to each world, so that a browser told to keep scripts
// for hours still gets what was published last.
const V = new URL(import.meta.url).search;
const { WORLDS } = await import('./registry.js' + V);

const q = new URLSearchParams(location.search);
const KEY = 'seen1';
const icon = document.getElementById('i');
const iconHome = icon ? icon.href : '';

// what this browser has been shown lately, oldest first
function seen() { try { const s = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(s) ? s : []; } catch (e) { return []; } }
function remember(id) {
  const s = seen().filter(x => x !== id);
  s.push(id);
  try { localStorage.setItem(KEY, JSON.stringify(s.slice(-40))); } catch (e) {}
}

// a world marked touch is only ever chosen on a touch screen (it can still be asked for by name)
const OPEN = WORLDS.filter(w => !w.touch || matchMedia('(pointer: coarse)').matches);

function weighted(list, w) {
  let total = 0;
  const ws = list.map(x => { const k = Math.max(0, w(x)); total += k; return k; });
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}

// Unfamiliar worlds are strongly preferred. A world seen last time is about thirty times
// less likely than one never seen; the penalty wears off as other worlds are visited.
function pick(not) {
  const s = seen();
  const pool = OPEN.filter(w => w.id !== not && !w.broken);
  return weighted(pool.length ? pool : OPEN, w => {
    const i = s.lastIndexOf(w.id);
    if (i < 0) return w.weight;
    const age = s.length - 1 - i;
    const fade = Math.min(1, .03 + age * age * .025);
    return w.weight * (pool.length > 3 ? fade : Math.max(fade, .3));
  });
}

// ---- the day's route ----
// A visitor has one way in per day and one order after it, so loading the page again shows
// nothing new: the only way further is to stay. Both come from who they are (a random name
// kept in this browser) and the date. A rare world is on most days not in the route at all.
// The entry is never the one they came in by last time. ?shuffle (or ?world=) is the old
// behaviour, a new draw on every load; a browser that keeps nothing gets that too.
const loose = q.has('shuffle') || q.has('world');
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function plan() {
  const now = new Date(), day = q.get('day1') || `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  let who, was = null;
  try {
    who = localStorage.getItem('who1');
    if (!who) { who = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('who1', who); }
    was = JSON.parse(localStorage.getItem('in1'));
  } catch (e) {}
  if (!who) return null;
  const r = seeded(hash(who + '|' + day));
  let pool = OPEN.filter(w => r() < w.weight);
  if (pool.length < 3) pool = OPEN.filter(w => w.weight >= 1);
  const out = [];
  while (pool.length) {
    let total = 0; for (const w of pool) total += w.weight;
    let k = r() * total, i = 0;
    while (i < pool.length - 1 && (k -= pool[i].weight) > 0) i++;
    out.push(pool.splice(i, 1)[0]);
  }
  const before = was && was.d === day ? was.p : was && was.e;
  if (out.length > 1 && out[0].id === before) out.push(out.shift());
  try { localStorage.setItem('in1', JSON.stringify({ d: day, e: out[0].id, p: before || null })); } catch (e) {}
  return out;
}
const route = loose ? null : plan();
let step = 0;
function onward(not) {
  if (!route) return pick(not);
  for (let i = 0; i < route.length; i++) {
    const w = route[++step % route.length];
    if (!w.broken && w.id !== not) return w;
  }
  return pick(not);
}

let current = null, busy = false, visible = 0, stay = Infinity;

async function enter(def, how) {
  if (busy) return;
  busy = true;
  const host = document.createElement('div');
  host.className = 'w';
  document.body.prepend(host);
  let handle = null;
  try {
    const mod = await def.load();
    handle = await mod.mount(host, {
      params: q,
      small: Math.min(innerWidth, innerHeight) < 600,
      reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
      leave: () => { if (current && current.host === host) next(); },
    });
  } catch (e) { console.error(def.id, e); }
  if (!handle) {
    def.broken = true;
    host.remove();
    busy = false;
    if (WORLDS.some(w => !w.broken)) return enter(onward(def.id), how);
    return;
  }
  remember(def.id);
  const old = current;
  current = { def, host, handle };
  if (old) {
    let t = TRANSITIONS[how] || TRANSITIONS.cut;
    if (t.needsCanvas && !handle.canvas) t = TRANSITIONS.cut;
    try { await t.run(old.host, host, old.handle, handle); } catch (e) { console.error(e); }
    try { old.handle.dispose(); } catch (e) { console.error(e); }
    old.host.remove();
    if (icon) icon.href = iconHome;
  }
  visible = 0;
  const [lo, hi] = def.stay;
  stay = q.has('solo') ? Infinity : q.has('stay') ? +q.get('stay') : lo * Math.pow(hi / lo, Math.random());
  busy = false;
}

function next() {
  if (busy) return;
  const forced = q.get('then');
  const def = (forced && current.def.id !== forced && WORLDS.find(w => w.id === forced)) || onward(current.def.id);
  const how = q.get('t') || weighted(Object.keys(TRANSITIONS), k => TRANSITIONS[k].weight);
  enter(def, how);
}

// only time actually spent looking counts
let last = performance.now();
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000);
  last = now;
  // a world in the middle of something (handle.busy) is not interrupted
  if (current && !busy && !(current.handle.busy && current.handle.busy())) { visible += dt; if (visible > stay) next(); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

enter(WORLDS.find(w => w.id === q.get('world')) || (route ? route[0] : pick(null)));

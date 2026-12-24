// Chooses which world a visitor is in, for how long, and how they get to the next one.
import { WORLDS } from './registry.js';
import { TRANSITIONS } from './transitions.js';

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
  const pool = WORLDS.filter(w => w.id !== not && !w.broken);
  return weighted(pool.length ? pool : WORLDS, w => {
    const i = s.lastIndexOf(w.id);
    if (i < 0) return w.weight;
    const age = s.length - 1 - i;
    const fade = Math.min(1, .03 + age * age * .025);
    return w.weight * (pool.length > 3 ? fade : Math.max(fade, .3));
  });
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
    if (WORLDS.some(w => !w.broken)) return enter(pick(def.id), how);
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
  const def = (forced && current.def.id !== forced && WORLDS.find(w => w.id === forced)) || pick(current.def.id);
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

enter(WORLDS.find(w => w.id === q.get('world')) || pick(null));

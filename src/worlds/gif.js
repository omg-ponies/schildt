// The site as it was before the worlds: whatever the day of the week is about, moving, full
// screen. Sunday clouds, Monday space, Tuesday a crocodile, Wednesday hamsters, Thursday
// batman, Friday applause, Saturday something trippy. A new picture every six seconds and
// never the same visit twice; a click is a small firework. The pictures are Giphy's: one
// search a visit, fifty answers, shuffled. With no answer the world gives up its turn.
// Dev: ?day=<0..6>, ?every=<s>.
import { loop } from '../kit.js';

const THEMES = ['clouds', 'space', 'crocodile', 'hamsters', 'batman', 'applause', 'trippy'];
const KEY = '7i7EMSlq48BdYNGdZE85wYLyoGf6M4Nz';
const SPARK = ['#FF4136', '#FF851B', '#FFDC00', '#01FF70', '#0074D9', '#B10DC9'];
const R = Math.random;

export async function mount(host, ctx) {
  const q = ctx.params, ac = new AbortController();
  const day = q.has('day') ? ((Math.floor(+q.get('day')) % 7) + 7) % 7 : new Date().getDay();
  const every = +q.get('every') || 6;

  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;inset:0;background:#000;overflow:hidden';
  host.append(box);
  const fx = document.createElement('canvas');
  fx.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
  box.append(fx);
  const g = fx.getContext('2d');

  // ---- the pictures ----
  let list = [], at = 0, failed = false, loading = 0, misses = 0, alive = true;
  const ready = [];
  let first = null;
  const got = new Promise(r => { first = r; });

  const pick = d => {
    const im = d.images || {};
    if (ctx.reduce) return (im.original_still || im['480w_still'] || {}).url;   // the same pictures, holding still
    const c = ctx.small ? [im.downsized, im.fixed_height] : [im.downsized_large, im.original, im.downsized];
    const ok = c.find(x => x && x.url && +(x.size || 0) < (ctx.small ? 2.4e6 : 7e6));
    return ok && ok.url;
  };

  function more() {
    if (!alive || loading || ready.length >= 2 || !list.length) return;
    if (misses > list.length) { failed = true; first(); return; }
    const url = list[at++ % list.length];
    const im = new Image();
    im.decoding = 'async';
    im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .5s ease-in-out';
    loading = 1;
    im.onload = () => { loading = 0; misses = 0; if (!alive) return; ready.push(im); first(); more(); };
    im.onerror = () => { loading = 0; misses++; more(); };
    im.src = url;
  }

  async function search(offset) {
    const r = await fetch(`https://api.giphy.com/v1/gifs/search?api_key=${KEY}&q=${THEMES[day]}&limit=50&offset=${offset}&rating=g`, { signal: ac.signal });
    if (!r.ok) throw new Error(r.status);
    return ((await r.json()).data || []).map(pick).filter(Boolean);
  }
  (async () => {
    try {
      list = await search(Math.floor(R() * 9) * 50);
      if (!list.length) list = await search(0);
    } catch (e) { list = []; }
    if (!list.length) { failed = true; first(); return; }
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    more();
  })();

  // ---- a firework where it was clicked ----
  const sparks = [];
  let clock = 0;
  addEventListener('pointerdown', e => {
    if (sparks.length > 1500) return;
    for (let i = 0; i < 100; i++) {
      const a = R() * 6.2832, d = R() * 100;
      sparks.push({ x: e.clientX, y: e.clientY, dx: Math.cos(a) * d, dy: Math.sin(a) * d, t0: clock, dur: .5 + R() * .5, col: SPARK[Math.floor(R() * SPARK.length)] });
    }
  }, { signal: ac.signal });

  function fireworks() {
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    if (fx.width !== W || fx.height !== H) { fx.width = W; fx.height = H; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i], k = (clock - s.t0) / s.dur;
      if (k >= 1) { sparks.splice(i, 1); continue; }
      const e = 1 - (1 - k) * (1 - k);
      g.globalAlpha = 1 - k; g.fillStyle = s.col;
      g.beginPath(); g.arc(s.x + s.dx * e, s.y + s.dy * e, 1.6 - .8 * k, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
  }

  // ---- the six seconds ----
  let cur = null, old = null, oldAt = 0, nextAt = 0, shown = false, left = false, dirty = false;
  const stop = loop((t, dt) => {
    clock += dt;
    if (failed && !shown && !left && clock > 1) { left = true; ctx.leave(); }
    if (ready.length && clock >= nextAt) {
      const im = ready.shift();
      box.insertBefore(im, fx);
      if (shown) { im.offsetWidth; } else im.style.transition = 'none';   // the first one is simply there
      im.style.opacity = 1;
      if (old) old.remove();
      old = cur; oldAt = clock; cur = im; shown = true;
      nextAt = clock + every;
      more();
    }
    if (old && clock - oldAt > .7) { old.remove(); old = null; }
    if (sparks.length || dirty) { fireworks(); dirty = sparks.length > 0; }
  });

  // come in with a picture if one arrives soon; otherwise in the dark, and it follows
  await Promise.race([got, new Promise(r => setTimeout(r, 2500))]);

  return {
    dispose() {
      alive = false; ac.abort(); stop();
      for (const im of ready) im.src = '';
      box.remove();
    },
  };
}

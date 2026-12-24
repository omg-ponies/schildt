// Small conveniences for worlds that want them. Nothing here is required: a world may
// ignore all of it and bring its own renderer.
import { createGL } from './gl.js';

// A full-screen WebGL2 canvas rendered at `scale` of the device resolution, never more than
// `maxPx` pixels on the long edge. Call fit() each frame; it returns true when the size changed.
export function stage(host, { scale = 1, maxPx = 1600, pixelated = false } = {}) {
  const canvas = document.createElement('canvas');
  if (pixelated) canvas.className = 'px';
  host.append(canvas);
  const glx = createGL(canvas);
  if (!glx) { canvas.remove(); return null; }
  const s = { canvas, glx, gl: glx.gl, w: 0, h: 0, aspect: 1, scale };
  s.fit = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2) * s.scale;
    let w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    const k = Math.min(1, maxPx / Math.max(w, h));
    w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
    if (w === s.w && h === s.h) return false;
    s.w = canvas.width = w; s.h = canvas.height = h; s.aspect = w / h;
    return true;
  };
  s.fit();
  s.lose = () => { const x = glx.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  return s;
}

// Pointer state in 0..1 with y up, plus per-frame movement. Call p.tick(dt) once a frame.
export function pointer(signal) {
  const p = { x: .5, y: .5, dx: 0, dy: 0, down: false, idle: 1e3, seen: false, presses: 0, wheel: 0, wheelX: 0 };
  let ax = 0, ay = 0, lx = null, ly = null;
  const at = e => {
    const x = e.clientX / innerWidth, y = 1 - e.clientY / innerHeight;
    if (lx !== null) { ax += x - lx; ay += y - ly; }
    lx = x; ly = y; p.x = x; p.y = y; p.idle = 0; p.seen = true;
  };
  const o = { signal, passive: true };
  addEventListener('pointermove', at, o);
  addEventListener('pointerdown', e => { lx = null; at(e); p.down = true; p.presses++; }, o);
  addEventListener('pointerup', () => { p.down = false; }, o);
  addEventListener('pointercancel', () => { p.down = false; lx = null; }, o);
  addEventListener('wheel', e => { p.wheel += e.deltaY; p.wheelX += e.deltaX; }, o);
  p.tick = dt => { p.dx = ax; p.dy = ay; ax = ay = 0; p.idle += dt; };
  return p;
}

// requestAnimationFrame loop with a clamped dt; returns a function that stops it.
export function loop(fn) {
  loop.last = fn;   // lets a frame be stepped by hand when measuring
  let alive = true, last = performance.now(), t = 0;
  const f = now => {
    if (!alive) return;
    const raw = (now - last) / 1000, dt = Math.min(.05, raw);
    last = now; t += dt;
    fn(t, dt, raw);   // raw is the real gap: large when the tab is in the background
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
  return () => { alive = false; };
}

// Watches frame time and lowers the render scale when the machine cannot keep up.
// Returns step(raw): feed it the real frame gap and it answers true when the machine is not
// keeping up and the world should render fewer pixels. Background-tab gaps are ignored.
export function governor() {
  let slow = 0, n = 0;
  return raw => {
    if (raw > .2) return false;
    if (++n < 40) return false;
    slow = slow * .96 + (raw > 1 / 34 ? .04 : 0);
    if (slow > .55) { slow = 0; n = 0; return true; }
    return false;
  };
}

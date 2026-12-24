// Clicks still release the two-pixel fireworks. The sparks now fall and stay.
// Each visit lays down one band; the cliff is kept between visits.
const N = 256, KEY = 's1', Q = 1500;

export function createSediment(E) {
  let layers = [];
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(s)) layers = s.filter(l => l && l.d && l.d.length === N);
  } catch (e) {}
  let cur = null, dirty = 0;
  const total = new Float32Array(N);
  const parts = [];

  function sum() {
    total.fill(0);
    for (const l of layers) for (let i = 0; i < N; i++) total[i] += l.d[i] / Q;
  }
  sum();

  const col = x => Math.max(0, Math.min(N - 1, Math.floor(x / E.aspect * N)));
  function ground(x) {
    const f = Math.max(0, Math.min(N - 1.001, x / E.aspect * N - .5));
    const i = Math.max(0, Math.floor(f)), k = f - i;
    return 1 - (total[i] * (1 - k) + total[Math.min(N - 1, i + 1)] * k);
  }

  function burst(x, y) {
    const hue = Math.random() * 360;
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.283, sp = .08 + Math.random() * .42;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - .12, c: `hsl(${(hue + Math.random() * 70) % 360},95%,${55 + Math.random() * 25}%)` });
    }
    if (parts.length > 500) parts.splice(0, parts.length - 500);
  }

  function land(x) {
    if (!cur) {
      cur = { h: Math.floor(Math.random() * 360), l: 30 + Math.floor(Math.random() * 22), d: new Array(N).fill(0) };
      layers.push(cur);
      if (layers.length > 40) { const a = layers.shift(); for (let i = 0; i < N; i++) layers[0].d[i] = Math.min(255, layers[0].d[i] + a.d[i]); }
    }
    let i = col(x);
    // roll downhill a little so it piles instead of spiking
    for (let n = 0; n < 4; n++) {
      const l = total[Math.max(0, i - 1)], r = total[Math.min(N - 1, i + 1)];
      if (l < total[i] - .0015 && l <= r) i = Math.max(0, i - 1);
      else if (r < total[i] - .0015) i = Math.min(N - 1, i + 1);
      else break;
    }
    if (total[i] < .3 && cur.d[i] < 250) { cur.d[i] += 3; total[i] += 3 / Q; dirty = 1; }
  }

  function update(dt) {
    for (let n = parts.length - 1; n >= 0; n--) {
      const p = parts[n];
      p.vy += 1.1 * dt; p.vx *= 1 - .6 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0 || p.x > E.aspect) { parts.splice(n, 1); continue; }
      if (p.y >= ground(p.x)) { land(p.x); parts.splice(n, 1); }
    }
    if (dirty) {
      dirty += dt;
      if (dirty > 2.5) { dirty = 0; try { localStorage.setItem(KEY, JSON.stringify(layers)); } catch (e) {} }
    }
  }

  function draw(ctx) {
    if (layers.length) {
      const base = new Float32Array(N);
      const dx = E.aspect / N;
      for (const l of layers) {
        ctx.fillStyle = `hsl(${l.h},32%,${l.l}%)`;
        ctx.beginPath();
        ctx.moveTo(0, 1 - base[0]);
        for (let i = 0; i < N; i++) ctx.lineTo((i + .5) * dx, 1 - base[i]);
        ctx.lineTo(E.aspect, 1 - base[N - 1]);
        for (let i = N - 1; i >= 0; i--) { base[i] += l.d[i] / Q; ctx.lineTo((i + .5) * dx, 1 - base[i] - .0008); }
        ctx.lineTo(0, 1 - base[0]);
        ctx.fill();
      }
    }
    const s = 2 / E.h;
    for (const p of parts) { ctx.fillStyle = p.c; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
  }

  return { burst, update, draw, ground, get active() { return parts.length > 0 || layers.length > 0; } };
}

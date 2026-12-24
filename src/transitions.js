// Ways of getting from one world to the next. Each is given the outgoing host element
// (on top) and the incoming one (already mounted and running underneath).
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frames = fn => new Promise(done => {
  const t0 = performance.now();
  const tick = now => { if (fn((now - t0) / 1000) === false) done(); else requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
const ease = t => t * t * (3 - 2 * t);

function cover(color) {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;inset:0;background:${color};z-index:5`;
  document.body.append(d);
  return d;
}

export const TRANSITIONS = {
  // no explanation
  cut: { weight: 6, async run() {} },

  // nothing at all, for long enough to wonder
  black: {
    weight: 1.2,
    async run(o) {
      const c = cover('#000');
      o.style.visibility = 'hidden';
      await sleep(1200 + Math.random() * Math.random() * 9000);
      c.remove();
    },
  },

  // an old television being switched off
  off: {
    weight: 1,
    async run(o) {
      const c = cover('#000');
      c.style.zIndex = 3; o.style.zIndex = 4;
      await frames(t => {
        const a = Math.min(1, t / .16), b = Math.max(0, Math.min(1, (t - .16) / .3));
        o.style.transform = `scale(${1 - .985 * ease(b)}, ${1 - .994 * ease(a)})`;
        o.style.filter = `brightness(${1 + a * 3})`;
        return t < .5;
      });
      o.style.visibility = 'hidden';
      await sleep(400 + Math.random() * 2600);
      c.remove();
    },
  },

  // the picture's right-hand nail gives way
  drop: {
    weight: 1,
    async run(o) {
      o.style.transformOrigin = '0 0';
      o.style.boxShadow = '0 0 60px rgba(0,0,0,.6)';
      let a = 0, v = 0, y = 0, vy = 0;
      let last = 0;
      await frames(t => {
        const dt = Math.min(.05, t - last); last = t;
        if (t < 1.9) { v += (Math.cos(a) * 3.2 - v * 1.1) * dt; a += v * dt; if (a > 1.45) { a = 1.45; v *= -.35; } }
        else { vy += 5200 * dt; y += vy * dt; }
        o.style.transform = `translateY(${y}px) rotate(${a}rad)`;
        return y < innerHeight * 2.4;
      });
    },
  },

  // straight into one point until it is a single colour
  dive: {
    weight: 1,
    async run(o) {
      o.style.transformOrigin = `${20 + Math.random() * 60}% ${20 + Math.random() * 60}%`;
      o.style.imageRendering = 'pixelated';
      await frames(t => {
        const k = Math.min(1, t / 1.7);
        o.style.transform = `scale(${Math.pow(90, k * k)})`;
        o.style.opacity = k > .82 ? String(1 - (k - .82) / .18) : '1';
        return k < 1;
      });
    },
  },

  // everything you were looking at was one pixel of the next thing
  pixel: {
    weight: 1.4,
    needsCanvas: true,
    async run(o, n, oh, nh) {
      const G = 44, rows = Math.max(8, Math.round(G * innerHeight / innerWidth));
      const m = document.createElement('canvas');
      m.width = G; m.height = rows;
      m.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;image-rendering:pixelated;z-index:2';
      const mc = m.getContext('2d');
      document.body.append(m);
      o.style.zIndex = 3;
      const i = 6 + Math.floor(Math.random() * (G - 12)), j = 3 + Math.floor(Math.random() * (rows - 6));
      const ox = (i / G) / (1 - 1 / G) * 100, oy = (j / rows) / (1 - 1 / rows) * 100;
      o.style.transformOrigin = m.style.transformOrigin = `${ox}% ${oy}%`;
      await frames(t => {
        try { mc.drawImage(nh.canvas, 0, 0, G, rows); } catch (e) {}
        const k = ease(Math.min(1, t / 2.6));
        const f = Math.pow(G, -k);
        o.style.transform = `scale(${f}, ${Math.pow(rows, -k)})`;
        m.style.transform = `scale(${G * f}, ${rows * Math.pow(rows, -k)})`;
        if (t > 2.6) o.style.opacity = String(Math.max(0, 1 - (t - 2.6) / .5));
        if (t > 3.3) m.style.opacity = String(Math.max(0, 1 - (t - 3.3) / 1.1));
        return t < 4.4;
      });
      m.remove();
    },
  },
};

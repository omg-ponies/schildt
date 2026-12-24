const G = 2.4, REST = .46;

export function createHamsters(E) {
  const list = [];
  let pushers = [], prevP = new Map(), ids = 1;
  const floor = x => (E.floorAt ? E.floorAt(x) : 1);

  function spawn() {
    const r = .05 + Math.random() * .022;
    list.push({
      id: ids++,
      x: r + Math.random() * (E.aspect - 2 * r), y: -r - .05, vx: (Math.random() - .5) * .5, vy: 0,
      a: (Math.random() - .5) * 1.2, w: (Math.random() - .5) * 5, r, sq: 0, sqv: 0, googly: false,
      tint: Math.random(),
    });
  }

  function thud(x, power) {
    for (const b of list) {
      const d = Math.abs(b.x - x);
      const k = power * Math.exp(-d * d * 3);
      b.vy -= k * 1.1; b.vx += (b.x < x ? -1 : 1) * k * .4; b.w += (Math.random() - .5) * k * 8;
    }
  }

  function setPushers(arr) { pushers = arr; }

  const snap = () => list.map(b => ({ ...b }));
  // put everyone back where they were, a little differently
  function restore(s) {
    for (let i = list.length - 1; i >= 0; i--) if (!s.some(o => o.id === list[i].id)) list.splice(i, 1);
    for (const o of s) {
      const b = list.find(h => h.id === o.id);
      const g = b ? b.googly : false;
      const t = b || {};
      Object.assign(t, o, { googly: g });
      t.vx += (Math.random() - .5) * .5; t.w += (Math.random() - .5) * 3;
      if (!b) list.push(t);
    }
  }

  // the one that has been here longest lets go of the floor
  function release() {
    const b = list.find(h => !h.up);
    if (b) { b.up = true; b.w = (Math.random() - .5) * 1.5; }
  }

  function step(h) {
    for (const b of list) {
      if (b.up) {
        b.vy += (-.22 - b.vy) * Math.min(1, h * 1.5);
        b.vx += (Math.sin(E.t * 1.3 + b.tint * 9) * .05 - b.vx) * Math.min(1, h * 2);
      } else { b.vy += G * h; b.vx += (E.wind || 0) * h; }
      b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
      const fl = floor(b.x);
      if (!b.up && b.y + b.r > fl) {
        b.y = fl - b.r;
        const sl = (floor(b.x + .012) - floor(b.x - .012)) / .024;
        b.vx += G * .6 * sl / (1 + sl * sl) * h;
        if (b.vy > 0) {
          const imp = b.vy;
          b.vy = -imp * REST;
          if (imp > .45) { b.sqv += imp * 2.2; E.splat(b.x / E.aspect, .02, 0, -.5, true); }
          if (Math.abs(b.vy) < .22) b.vy = 0;
        }
        b.w += (b.vx / b.r - b.w) * Math.min(1, h * 12);
        b.vx *= 1 - Math.min(1, h * 1.3);
        if (Math.abs(b.vx) < .004) { b.vx = 0; b.w = 0; }
      }
      if (b.x < b.r) { b.x = b.r; if (b.vx < 0) b.vx *= -.4; }
      if (b.x > E.aspect - b.r) { b.x = E.aspect - b.r; if (b.vx > 0) b.vx *= -.4; }
      for (const p of pushers) {
        const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), m = b.r + p.r;
        if (d < m && d > 1e-5) {
          const nx = dx / d, ny = dy / d;
          b.x += nx * (m - d); b.y += ny * (m - d);
          const rel = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny;
          if (rel < 0) {
            b.vx -= rel * 1.15 * nx; b.vy -= rel * 1.15 * ny;
            b.w += (p.vx * ny - p.vy * nx) * -6;
          }
        }
      }
      b.sqv += (-b.sq * 220 - b.sqv * 13) * h;
      b.sq += b.sqv * h;
      b.sq = Math.max(-.3, Math.min(.3, b.sq));
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
        if (d >= m || d < 1e-5) continue;
        const nx = dx / d, ny = dy / d, o = (m - d) * .5;
        a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const jn = -rel * .65;
          a.vx -= jn * nx; a.vy -= jn * ny; b.vx += jn * nx; b.vy += jn * ny;
          const tv = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
          a.w += tv * 1.5; b.w += tv * 1.5;
        }
      }
    }
  }

  function update(dt) {
    for (const p of pushers) {
      const q = prevP.get(p.k);
      p.vx = p.vy = 0;
      if (q && dt > 0) {
        p.vx = (p.x - q.x) / dt; p.vy = (p.y - q.y) / dt;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > 6) { p.vx *= 6 / sp; p.vy *= 6 / sp; }
      }
    }
    prevP = new Map(pushers.map(p => [p.k, { x: p.x, y: p.y }]));
    step(dt / 2); step(dt / 2);
    for (let i = list.length - 1; i >= 0; i--) if (list[i].up && list[i].y < -list[i].r - .15) list.splice(i, 1);
  }

  function eyeAnchors(b) {
    const out = [];
    const c = Math.cos(b.a), s = Math.sin(b.a);
    for (const sx of [-1, 1]) {
      const lx = sx * .33 * b.r, ly = -.25 * b.r;
      out.push({ x: b.x + (lx * c - ly * s) * (1 + b.sq), y: b.y + (lx * s + ly * c) * (1 - b.sq) });
    }
    return out;
  }

  function draw(ctx) {
    for (const b of list) {
      const fy = floor(b.x);
      const hgt = Math.max(0, fy - b.r - b.y);
      const sh = Math.max(0, 1 - hgt * 4);
      if (sh > 0) {
        ctx.fillStyle = `rgba(0,0,0,${.28 * sh})`;
        ctx.beginPath(); ctx.ellipse(b.x, fy - .005, b.r * (1.05 - .3 * sh + .3), b.r * .16, 0, 0, 7); ctx.fill();
      }
    }
    for (const b of list) {
      const r = b.r;
      const body = b.tint < .5 ? '#c98f4a' : '#b9834a';
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(1 + b.sq, 1 - b.sq);
      ctx.rotate(b.a);
      ctx.scale(r, r);
      ctx.fillStyle = '#e3a394';
      for (const [fx, fy] of [[-.45, .84], [.45, .84], [-.82, .42], [.82, .42]]) {
        ctx.beginPath(); ctx.ellipse(fx, fy, .2, .13, 0, 0, 7); ctx.fill();
      }
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#a87236';
        ctx.beginPath(); ctx.arc(sx * .56, -.76, .24, 0, 7); ctx.fill();
        ctx.fillStyle = '#e3a394';
        ctx.beginPath(); ctx.arc(sx * .56, -.76, .13, 0, 7); ctx.fill();
      }
      ctx.fillStyle = body;
      ctx.strokeStyle = '#6b431c';
      ctx.lineWidth = .07;
      ctx.beginPath(); ctx.ellipse(0, 0, 1, .9, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f1dfbf';
      ctx.beginPath(); ctx.ellipse(0, .32, .62, .46, 0, 0, 7); ctx.fill();
      if (!b.googly) {
        ctx.fillStyle = '#120c08';
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * .33, -.25, .09, 0, 7); ctx.fill(); }
      }
      ctx.fillStyle = '#d98a86';
      ctx.beginPath(); ctx.arc(0, -.03, .06, 0, 7); ctx.fill();
      ctx.restore();
    }
  }

  return { list, spawn, release, thud, setPushers, snap, restore, update, draw, eyeAnchors };
}

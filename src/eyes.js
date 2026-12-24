// Googly eyes on things that should not have them. Pupils are loose discs
// under gravity that fight it to stare at the pointer, or at nothing.
export function createEyes(E, hamsters) {
  const pairs = [];
  let spot = null, away = 0;

  function eye() { return { qx: 0, qy: 0, vx: 0, vy: 0, px: null, py: null, pvx: 0, pvy: 0 }; }

  function add() {
    const free = hamsters.list.filter(b => !b.googly && b.y > 0);
    const R = .017 + Math.random() * .016;
    const life = 22 + Math.random() * 28;
    if (free.length && Math.random() < .6) {
      const b = free[Math.floor(Math.random() * free.length)];
      b.googly = true;
      pairs.push({ host: b, R: b.r * .26, t: 0, life, e: [eye(), eye()] });
      return;
    }
    let x, y;
    const r = Math.random();
    if (r < .3) { x = Math.random() < .5 ? .07 : E.aspect - .07; y = Math.random() < .5 ? .06 : .94; }
    else { x = .1 + Math.random() * (E.aspect - .2); y = .12 + Math.random() * .7; }
    pairs.push({ x, y, R, t: 0, life, e: [eye(), eye()] });
  }

  function anchors(p) {
    if (p.host) return hamsters.eyeAnchors(p.host);
    return [{ x: p.x - p.R * 1.15, y: p.y }, { x: p.x + p.R * 1.15, y: p.y }];
  }

  function update(dt) {
    const ptr = { x: E.pointer.x * E.aspect, y: 1 - E.pointer.y };
    if (E.pointer.idle > 6) {
      if (!spot) spot = { x: .15 + Math.random() * (E.aspect - .3), y: .15 + Math.random() * .6, age: 0 };
      spot.age = 0;
    } else if (spot) {
      spot.age += dt;
      if (away <= 0 && Math.hypot(ptr.x - spot.x, ptr.y - spot.y) < .1) away = 2.4;
      if (away <= 0 && spot.age > 7) spot = null;
    }
    if (away > 0) { away -= dt; if (away <= 0) spot = null; }

    for (let i = pairs.length - 1; i >= 0; i--) {
      const p = pairs[i];
      p.t += dt;
      if (p.t > p.life || (p.host && !hamsters.list.includes(p.host))) {
        if (p.host) p.host.googly = false;
        pairs.splice(i, 1);
        continue;
      }
      const an = anchors(p);
      const L = p.R * .5;
      for (let k = 0; k < 2; k++) {
        const e = p.e[k], a = an[k];
        let ax = 0, ay = 0;
        if (e.px !== null && dt > 0) {
          const vx = (a.x - e.px) / dt, vy = (a.y - e.py) / dt;
          ax = (vx - e.pvx) / dt; ay = (vy - e.pvy) / dt;
          e.pvx = vx; e.pvy = vy;
          const m = Math.hypot(ax, ay);
          if (m > 60) { ax *= 60 / m; ay *= 60 / m; }
        }
        e.px = a.x; e.py = a.y;
        let tx, ty;
        if (spot) { tx = spot.x - a.x; ty = spot.y - a.y; if (away > 0) { tx = -tx; ty = -ty; } }
        else { tx = ptr.x - a.x; ty = ptr.y - a.y; }
        const tl = Math.hypot(tx, ty) || 1;
        const gx = tx / tl * L * .85, gy = ty / tl * L * .85;
        const fx = -ax * .9 + (gx - e.qx) * 55 - e.vx * 7;
        const fy = 1.6 - ay * .9 + (gy - e.qy) * 55 - e.vy * 7;
        e.vx += fx * dt; e.vy += fy * dt;
        e.qx += e.vx * dt; e.qy += e.vy * dt;
        const d = Math.hypot(e.qx, e.qy);
        if (d > L) {
          const nx = e.qx / d, ny = e.qy / d;
          e.qx = nx * L; e.qy = ny * L;
          const vn = e.vx * nx + e.vy * ny;
          if (vn > 0) { e.vx -= 1.45 * vn * nx; e.vy -= 1.45 * vn * ny; }
        }
      }
    }
  }

  function draw(ctx) {
    for (const p of pairs) {
      const an = anchors(p);
      const pop = Math.min(1, p.t / .18) * Math.min(1, (p.life - p.t) / .12);
      const R = p.R * (pop < 1 ? pop * (1.25 - .25 * pop) : 1);
      if (R <= 0) continue;
      for (let k = 0; k < 2; k++) {
        const a = an[k], e = p.e[k];
        ctx.fillStyle = '#fbfaf5';
        ctx.strokeStyle = '#1c1a18';
        ctx.lineWidth = R * .14;
        ctx.beginPath(); ctx.arc(a.x, a.y, R, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0b0a0a';
        ctx.beginPath(); ctx.arc(a.x + e.qx * (R / p.R), a.y + e.qy * (R / p.R), R * .5, 0, 7); ctx.fill();
      }
    }
  }

  return { add, update, draw, get count() { return pairs.length; } };
}

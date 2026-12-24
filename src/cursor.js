const ARROW = [[0, 0], [0, 16.2], [4.3, 12.3], [7.1, 18.7], [9.7, 17.6], [6.9, 11.4], [12.2, 11.4]];
const HIP = [6.4, 14.6];

export function createCursor(E, overlay) {
  const ctx = overlay.getContext('2d');
  const fine = matchMedia('(pointer: fine)').matches;
  const S = fine ? 1.15 : 1.5;
  const UP = 13 * S, LO = 13 * S, LEGH = 22 * S, STRIDE = 19 * S, SPEED = 58 * S;
  const c = {
    x: -40, y: 300, mode: fine ? 'held' : 'away', rise: 0, dir: 1,
    feet: [{ x: 0, y: 0, fx: 0, tx: 0, t: 1 }, { x: 0, y: 0, fx: 0, tx: 0, t: 1 }],
    target: null, wait: 0, idleNeed: 3, seen: false, lastFoot: 1, enterAt: 7 + Math.random() * 6,
  };
  if (fine) document.documentElement.style.cursor = 'none';

  function hip() { return [c.x + HIP[0] * S, c.y + HIP[1] * S - c.rise * LEGH]; }

  function plant() {
    const [hx, hy] = hip();
    c.feet[0].x = hx - 3 * S; c.feet[1].x = hx + 3 * S;
    for (const f of c.feet) { f.y = hy + LEGH; f.t = 1; }
  }

  function pick() {
    const W = innerWidth, H = innerHeight, r = Math.random();
    if (r < .3) c.target = { x: Math.random() < .5 ? 6 : W - 22, y: c.y, look: 3 + Math.random() * 4 };
    else if (r < .45) c.target = { x: c.x - c.dir * (30 + Math.random() * 60), y: c.y, look: .4 };
    else c.target = { x: 40 + Math.random() * (W - 80), y: Math.min(H - 60, Math.max(30, c.y + (Math.random() - .5) * H * .35)), look: .6 + Math.random() * 2.5 };
  }

  function snap(x, y) {
    c.x = x; c.y = y; c.mode = 'held'; c.rise = 0; c.target = null; c.seen = true;
  }

  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') snap(e.clientX, e.clientY); }, { signal: E.signal });
  addEventListener('pointerdown', e => { snap(e.clientX, e.clientY); }, { signal: E.signal });
  document.addEventListener('mouseleave', () => { if (c.mode === 'held') c.seen = false; }, { signal: E.signal });

  function update(dt) {
    const W = innerWidth;
    if (c.mode === 'away') {
      if (E.t > c.enterAt) {
        c.mode = 'walk'; c.rise = 1; c.x = -30; c.y = innerHeight * (.35 + Math.random() * .4);
        plant(); c.target = { x: W * (.3 + Math.random() * .4), y: c.y, look: 2 }; c.seen = true;
      }
      return;
    }
    if (c.mode === 'held') {
      if (c.seen && !E.hold && E.pointer.idle > c.idleNeed && !E.pointer.down) {
        c.mode = 'rise'; plant(); c.idleNeed = Math.max(1.8, c.idleNeed - .3);
      }
      return;
    }
    if (c.mode === 'rise') {
      c.rise = Math.min(1, c.rise + dt / .55);
      const [hx, hy] = hip();
      for (const f of c.feet) f.y = hy + LEGH * c.rise + (1 - c.rise) * 0;
      if (c.rise >= 1) { c.mode = 'walk'; c.wait = .5; plant(); }
      return;
    }
    if (c.wait > 0) { c.wait -= dt; return; }
    if (!c.target) pick();
    const dx = c.target.x - c.x, dy = c.target.y - c.y, d = Math.hypot(dx, dy);
    if (d < 3) { c.wait = c.target.look; const cb = c.target.cb; c.target = null; if (cb) cb(); return; }
    c.dir = dx >= 0 ? 1 : -1;
    const step = Math.min(d, SPEED * dt);
    c.x += dx / d * step; c.y += dy / d * step;
    const [hx, hy] = hip();
    const gy = hy + LEGH;
    const moving = c.feet.some(f => f.t < 1);
    for (let i = 0; i < 2; i++) {
      const f = c.feet[i];
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / .17);
        f.x = f.fx + (f.tx - f.fx) * f.t;
        f.y = gy - Math.sin(f.t * Math.PI) * 6.5 * S;
        if (f.t >= 1) {
          f.y = gy;
          E.splat(f.x / W, 1 - f.y / innerHeight, c.dir * .3, -.1, true);
        }
      } else {
        f.y = gy;
        if (!moving && i !== c.lastFoot && (hx - f.x) * c.dir > STRIDE * .5) {
          f.fx = f.x; f.tx = hx + c.dir * STRIDE * .55 + (i ? 2.5 : -2.5) * S; f.t = 0; c.lastFoot = i;
          break;
        }
      }
    }
  }

  function leg(hx, hy, f, side) {
    let dx = f.x - hx, dy = f.y - hy;
    let d = Math.hypot(dx, dy);
    const max = UP + LO - .01;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    const a = Math.atan2(dy, dx);
    const k = Math.acos(Math.min(1, Math.max(-1, (UP * UP + d * d - LO * LO) / (2 * UP * d || 1))));
    const ka = a + k * side;
    const kx = hx + Math.cos(ka) * UP, ky = hy + Math.sin(ka) * UP;
    const fx = hx + dx, fy = hy + dy;
    ctx.beginPath();
    ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy);
    ctx.lineTo(fx + c.dir * 5 * S, fy);
    ctx.stroke();
  }

  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = innerWidth, H = innerHeight;
    if (overlay.width !== Math.round(W * dpr) || overlay.height !== Math.round(H * dpr)) {
      overlay.width = Math.round(W * dpr); overlay.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (c.mode === 'away' || !c.seen) return;
    let bob = 0;
    if (c.mode !== 'held') {
      const [hx, hy0] = hip();
      const sw = c.feet.find(f => f.t < 1);
      bob = sw ? Math.sin(sw.t * Math.PI) * 1.6 * S : 0;
      const hy = hy0 + bob;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.2 * S;
      leg(hx, hy, c.feet[0], 1); leg(hx, hy, c.feet[1], -1);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 2.1 * S;
      leg(hx, hy, c.feet[0], 1); leg(hx, hy, c.feet[1], -1);
    }
    const ay = c.y - c.rise * LEGH + bob;
    const lean = c.mode === 'walk' && c.target ? c.dir * .07 : 0;
    ctx.save();
    ctx.translate(c.x + HIP[0] * S, ay + HIP[1] * S);
    ctx.rotate(lean);
    ctx.translate(-HIP[0] * S, -HIP[1] * S);
    ctx.beginPath();
    ARROW.forEach(([x, y], i) => i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S));
    ctx.closePath();
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2 * S; ctx.stroke();
    // left resting on a cold pane, it ices over
    const ice = E.hold && c.mode === 'held' ? Math.max(0, Math.min(1, (E.pointer.idle - 2.5) / 9)) : 0;
    ctx.fillStyle = ice > 0 ? `rgb(${Math.round(200 * ice)},${Math.round(225 * ice)},${Math.round(245 * ice)})` : '#000';
    ctx.globalAlpha = 1 - ice * .45;
    ctx.fill();
    ctx.restore();
  }

  function pos() {
    if (c.mode === 'away' || !c.seen) return null;
    const lift = c.mode === 'held' ? 0 : c.rise * LEGH * .5;
    return { x: c.x + 5 * S, y: c.y + 9 * S - lift };
  }

  // ask it to walk somewhere; only works while it is on its feet
  function visit(x, y, cb) {
    if (c.mode !== 'walk') return false;
    c.target = { x, y, look: 1.6, cb }; c.wait = 0;
    return true;
  }

  return { update, draw, pos, visit, get walking() { return c.mode === 'walk'; } };
}

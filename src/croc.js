// A crocodile, more or less. The proportions and the number of legs are rolled each time.
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createCroc(E) {
  let c = null;

  function start() {
    if (c) return;
    const dir = Math.random() < .5 ? 1 : -1;
    const T = .055 + Math.random() * .035;
    const L = .55 + Math.random() * Math.random() * 1.5;
    const pairs = [1, 2, 2, 2, 3, 4, 6, 9][Math.floor(Math.random() * 8)];
    const leg = T * (.6 + Math.random() * .9);
    const HL = 2.5 * T + .05 * L;
    const TL = (L - HL) * .45;
    c = {
      dir, T, L, pairs, leg, HL, TL, x: dir > 0 ? -.03 : E.aspect + .03,
      sp: .07 + Math.random() * .07, t: 0, jaw: 0, pause: 0,
      stopAt: Math.random() < .7 ? E.aspect * (.3 + Math.random() * .4) : null, feet: [],
    };
    const stride = leg * 1.5 + .02;
    c.stride = stride;
    const a = HL + .1 * TL, b = pairs > 4 ? HL + TL + (L - HL - TL) * .45 : HL + .92 * TL;
    for (let i = 0; i < pairs; i++) {
      const u = pairs === 1 ? (a + b) / 2 : a + (b - a) * i / (pairs - 1);
      for (let side = 0; side < 2; side++) {
        const ph = (i * .5 + side * .5 + .25) % 1;
        c.feet.push({ u, side, x: c.x - dir * u + dir * stride * (ph - .5), st: -1, from: 0, to: 0, lift: 0 });
      }
    }
  }

  // half thickness and centre height along the body, u = distance behind the snout tip
  function half(u) {
    if (u < c.HL + c.TL) return c.T / 2 * (.86 + .14 * Math.sin(Math.PI * Math.max(0, u - c.HL) / c.TL));
    const f = (u - c.HL - c.TL) / (c.L - c.HL - c.TL);
    return Math.max(.003, c.T / 2 * .86 * Math.pow(1 - f, .8));
  }
  function mid(u) {
    const base = 1 - c.leg - c.T / 2 + Math.sin(c.t * 5) * .0025 * (c.pause > 0 ? 0 : 1);
    const f = smooth(0, .75, (u - c.HL - c.TL) / (c.L - c.HL - c.TL));
    return base + (1 - half(u) - base) * f + Math.sin(u * 16 - c.t * 3) * .006 * f * (1 - f) * 4;
  }
  const X = u => c.x - c.dir * u;

  function update(dt) {
    if (!c) return;
    c.t += dt;
    let jawT = 0;
    if (c.pause > 0) {
      c.pause -= dt;
      if (c.pause > .8 && c.pause < 3.2) jawT = .6;
    } else {
      c.x += c.dir * c.sp * dt;
      if (c.stopAt !== null && (c.x - c.stopAt) * c.dir > 0) { c.pause = 4; c.stopAt = null; }
    }
    c.jaw += (jawT - c.jaw) * Math.min(1, dt * (jawT ? 2.2 : 7));
    for (const f of c.feet) {
      const hip = X(f.u);
      if (f.st < 0) {
        if ((hip - f.x) * c.dir > c.stride * .5) { f.st = 0; f.from = f.x; f.to = hip + c.dir * c.stride * .5; }
      } else {
        f.st += dt / .24;
        const k = Math.min(1, f.st);
        f.x = f.from + (f.to - f.from) * k;
        f.lift = Math.sin(k * Math.PI) * c.leg * .4;
        if (f.st >= 1) {
          f.st = -1; f.lift = 0;
          if (f.side === 0) E.splat(f.x / E.aspect, .03, c.dir * .25, -.1, true);
        }
      }
    }
    const tail = X(c.L);
    if ((c.dir > 0 && tail > E.aspect + .05) || (c.dir < 0 && tail < -.05)) c = null;
  }

  function pushers() {
    if (!c) return [];
    const out = [
      { k: 'c0', x: X(c.HL * .15), y: mid(0), r: c.T * .3 },
      { k: 'c1', x: X(c.HL * .6), y: mid(0), r: c.T * .46 },
    ];
    let n = 2;
    for (let u = c.HL; u < c.L * .85; u += c.T * .8) out.push({ k: 'c' + n++, x: X(u), y: mid(u), r: half(u) });
    return out;
  }

  function legs(ctx, side) {
    for (const f of c.feet) {
      if (f.side !== side) continue;
      const hx = X(f.u), hy = mid(f.u) + half(f.u) * .35;
      const fy = 1 - f.lift - .004;
      const kx = (hx + f.x) / 2 - c.dir * c.leg * .28, ky = (hy + fy) / 2;
      const path = () => {
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(f.x, fy);
        ctx.lineTo(f.x + c.dir * c.T * .28, fy); ctx.stroke();
      };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#27401b'; ctx.lineWidth = c.T * .36; path();
      ctx.strokeStyle = side ? '#456d2b' : '#5f8f3a'; ctx.lineWidth = c.T * .24; path();
    }
  }

  function draw(ctx) {
    if (!c) return;
    const { T, HL, L } = c;
    legs(ctx, 1);

    const N = 30, top = [], bot = [];
    for (let i = 0; i <= N; i++) {
      const u = HL + (L - HL) * i / N, y = mid(u), w = half(u);
      top.push([X(u), y - w]); bot.push([X(u), y + w, y, w]);
    }
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#5f8f3a'; ctx.strokeStyle = '#27401b'; ctx.lineWidth = T * .07;
    ctx.beginPath();
    top.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c3cf93';
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const b = bot[i]; ctx.lineTo(b[0], b[2] + b[3] * .4); }
    for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1] - T * .03);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3c6426';
    for (let u = HL + T * .3; u < L * .93; u += T * .5) {
      const w = half(u), y = mid(u) - w;
      ctx.beginPath();
      ctx.moveTo(X(u - T * .2), y + w * .1); ctx.lineTo(X(u), y - w * .5); ctx.lineTo(X(u + T * .2), y + w * .1);
      ctx.fill();
    }

    // head, drawn facing +x and mirrored
    ctx.save();
    ctx.translate(X(HL), mid(HL));
    ctx.scale(c.dir, 1);
    const h = T / 2 * .86;
    ctx.lineWidth = T * .07; ctx.strokeStyle = '#27401b';
    if (c.jaw > .02) {
      ctx.fillStyle = '#b8505a';
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(HL * .9 * Math.cos(c.jaw), -HL * .9 * Math.sin(c.jaw)); ctx.lineTo(HL * .9, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#c3cf93';
    ctx.beginPath(); ctx.moveTo(-T * .1, 0); ctx.lineTo(-T * .1, h); ctx.lineTo(HL * .6, h * .55); ctx.lineTo(HL, h * .2); ctx.lineTo(HL, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let x = HL * .2; x < HL * .95; x += T * .2) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + T * .07, -T * .11); ctx.lineTo(x + T * .14, 0); ctx.fill();
    }
    ctx.save();
    ctx.rotate(-c.jaw);
    for (let x = HL * .28; x < HL * .95; x += T * .2) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + T * .07, T * .11); ctx.lineTo(x + T * .14, 0); ctx.fill();
    }
    ctx.fillStyle = '#5f8f3a';
    ctx.beginPath(); ctx.moveTo(-T * .1, 0); ctx.lineTo(-T * .1, -h);
    ctx.lineTo(HL * .32, -h * 1.02); ctx.lineTo(HL * .5, -h * .55); ctx.lineTo(HL * .86, -h * .42);
    ctx.quadraticCurveTo(HL * 1.02, -h * .62, HL, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(HL * .24, -h * 1.02, T * .2, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4f1dc';
    ctx.beginPath(); ctx.arc(HL * .24, -h * 1.05, T * .125, 0, 7); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.ellipse(HL * .24, -h * 1.05, T * .035, T * .11, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(HL * .93, -h * .44, T * .03, 0, 7); ctx.fill();
    ctx.restore();
    ctx.restore();

    legs(ctx, 0);
  }

  return { start, update, draw, pushers, get active() { return !!c; } };
}

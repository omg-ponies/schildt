// Applause, for no reason that anyone could give.
// The hands are cut out of an old engraving: paper, ink, a little hatching on the far side.
const SLEEVE = ['#2b2b33', '#5a2d2d', '#2d4a5a', '#4a4a2d', '#3d2d5a', '#22201f'];
const INK = '#1b1714', PAPER = '#f1e9d6';
const PI = Math.PI;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Seen from behind, wrist at the origin, fingers up, thumb on +x.
// little, ring, middle, index: knuckle x, knuckle y, length, half width at the knuckle, at the tip, lean
const FING = [
  [-.325, -.80, .50, .105, .084, -.10],
  [-.115, -.93, .72, .114, .090, -.03],
  [.105, -.97, .80, .118, .093, .02],
  [.325, -.90, .70, .116, .090, .07],
];

function capsule(ctx, ax, ay, bx, by, r0, r1) {
  const a = Math.atan2(by - ay, bx - ax);
  ctx.moveTo(bx + r1 * Math.cos(a - PI / 2), by + r1 * Math.sin(a - PI / 2));
  ctx.arc(bx, by, r1, a - PI / 2, a + PI / 2);
  ctx.arc(ax, ay, r0, a + PI / 2, a + PI * 1.5);
  ctx.closePath();
}

function palm(ctx) {
  ctx.moveTo(-.30, .14);
  ctx.bezierCurveTo(-.36, -.2, -.52, -.45, -.46, -.8);
  ctx.bezierCurveTo(-.4, -1.06, .4, -1.1, .46, -.86);
  ctx.bezierCurveTo(.5, -.6, .38, -.3, .30, .14);
  ctx.closePath();
}

function hand(ctx, open, ring) {
  const spread = .025 + .085 * open;
  const g = FING.map((f, i) => {
    const a = f[5] + (i - 1.5) * spread, dx = Math.sin(a), dy = -Math.cos(a);
    return { a, dx, dy, ax: f[0], ay: f[1], bx: f[0] + dx * f[2], by: f[1] + dy * f[2], len: f[2], r0: f[3], r1: f[4] };
  });
  const ta = .5 + .34 * open, tx = Math.sin(ta), ty = -Math.cos(ta);
  const T = { ax: .43, ay: -.5, bx: .43 + tx * .56, by: -.5 + ty * .56 };

  // one outline round everything: ink first, paper over the inside of it
  ctx.beginPath();
  palm(ctx);
  ctx.moveTo(.36 + .2 * Math.cos(.3), -.42 + .2 * Math.sin(.3));
  ctx.ellipse(.36, -.42, .2, .32, .3, 0, PI * 2);
  ctx.closePath();
  capsule(ctx, T.ax - tx * .1, T.ay - ty * .1, T.bx, T.by, .135, .104);
  for (const f of g) capsule(ctx, f.ax - f.dx * .17, f.ay - f.dy * .17, f.bx, f.by, f.r0, f.r1);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = .11; ctx.stroke();
  ctx.fillStyle = PAPER; ctx.fill();

  // the engraver's shadow down the outside of the palm
  ctx.save();
  ctx.beginPath(); palm(ctx); ctx.clip();
  ctx.beginPath();
  for (let y = -.98; y < .2; y += .062) {
    const l = .13 + .15 * Math.sin((y + 1) * 2.6);
    ctx.moveTo(-.6, y + .07); ctx.lineTo(-.47 + l, y - .03);
  }
  ctx.lineWidth = .026; ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  for (const f of g) {
    const nx = Math.cos(f.a), ny = Math.sin(f.a);
    // the sides, so that closed fingers are still four fingers
    for (const k of [-1, 1]) {
      ctx.moveTo(f.ax + nx * f.r0 * k, f.ay + ny * f.r0 * k);
      ctx.lineTo(f.bx + nx * f.r1 * k, f.by + ny * f.r1 * k);
    }
    // knuckle, the two creases of the middle joint, the nail
    const s0 = PI * 1.2 + f.a, cy = f.ay + .04;
    ctx.moveTo(f.ax + .08 * Math.cos(s0), cy + .08 * Math.sin(s0));
    ctx.arc(f.ax, cy, .08, s0, PI * 1.8 + f.a);
    for (const t of [.44, .5]) {
      const mx = mix(f.ax, f.bx, t), my = mix(f.ay, f.by, t), w = f.r0 * (t < .47 ? .55 : .4);
      ctx.moveTo(mx - nx * w, my - ny * w); ctx.lineTo(mx + nx * w, my + ny * w);
    }
    const qx = f.bx - f.dx * .015, qy = f.by - f.dy * .015, rx = f.r1 * .6;
    ctx.moveTo(qx + rx * nx, qy + rx * ny);
    ctx.ellipse(qx, qy, rx, f.r1 * .85, f.a, 0, PI);
    // hatching up the outside of each finger
    for (let t = .1; t < .9; t += .1) {
      const px = mix(f.ax, f.bx, t) - nx * f.r0, py = mix(f.ay, f.by, t) - ny * f.r0;
      ctx.moveTo(px, py); ctx.lineTo(px + nx * f.r0 * .62 + f.dx * .04, py + ny * f.r0 * .62 + f.dy * .04);
    }
  }
  // tendons across the back
  for (const f of FING) { ctx.moveTo(f[0] * .92, f[1] + .2); ctx.lineTo(f[0] * .6, f[1] + .5); }
  // the thumb: its joint, and the fold where it leaves the hand
  const jx = mix(T.ax, T.bx, .52), jy = mix(T.ay, T.by, .52);
  ctx.moveTo(jx - ty * .07, jy + tx * .07); ctx.lineTo(jx + ty * .07, jy - tx * .07);
  ctx.moveTo(.3, -.2); ctx.quadraticCurveTo(.2, -.45, .33, -.68);
  ctx.lineWidth = .028; ctx.stroke();

  if (ring) {
    const f = g[1], nx = Math.cos(f.a), ny = Math.sin(f.a);
    const mx = mix(f.ax, f.bx, .2), my = mix(f.ay, f.by, .2);
    ctx.beginPath(); ctx.moveTo(mx - nx * f.r0, my - ny * f.r0); ctx.lineTo(mx + nx * f.r0, my + ny * f.r0);
    ctx.lineWidth = .075; ctx.stroke();
  }
}

// The arm below it, y running down the forearm and off the picture.
function sleeve(ctx, h) {
  ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = .075;
  const bare = h.cuff === 3;
  ctx.beginPath();
  ctx.moveTo(bare ? -.27 : -.36, bare ? 0 : .3); ctx.lineTo(-.6, 8); ctx.lineTo(.6, 8); ctx.lineTo(bare ? .27 : .36, bare ? 0 : .3);
  ctx.closePath();
  ctx.fillStyle = bare ? PAPER : h.col; ctx.fill(); ctx.stroke();
  ctx.beginPath();
  if (bare) for (let y = .3; y < 8; y += .11) { const x = -.28 - y * .04; ctx.moveTo(x, y); ctx.lineTo(x + .2, y - .07); }
  else for (const x of [-.2, -.08]) { ctx.moveTo(x - .02, .8); ctx.lineTo(x * 1.6 - .04, 7.6); }
  ctx.strokeStyle = bare ? INK : 'rgba(241,233,214,.3)'; ctx.lineWidth = .03; ctx.stroke();
  ctx.strokeStyle = INK;
}

function cuff(ctx, h) {
  ctx.strokeStyle = INK; ctx.fillStyle = PAPER; ctx.lineWidth = .075;
  if (h.cuff === 3) { // a bare arm and a bangle
    ctx.beginPath(); ctx.ellipse(0, .42, .33, .07, 0, 0, PI * 2); ctx.fill(); ctx.stroke();
    return;
  }
  ctx.beginPath();
  if (h.cuff === 1) { // lace
    ctx.moveTo(-.42, .48);
    for (let i = 0; i < 5; i++) { const x = -.42 + (i + .5) * .168; ctx.arc(x, .12, .084, PI, 0); }
    ctx.lineTo(.42, .48);
  } else ctx.rect(-.4, .08, .8, .4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  if (h.cuff === 1) { ctx.moveTo(-.42, .34); ctx.lineTo(.42, .34); }
  else if (h.cuff === 2) { ctx.moveTo(-.4, .21); ctx.lineTo(.4, .21); ctx.moveTo(-.4, .34); ctx.lineTo(.4, .34); }
  else { ctx.moveTo(-.18, .28); ctx.arc(-.23, .28, .05, 0, PI * 2); }
  ctx.lineWidth = .035; ctx.stroke();
}

export function createOvation(E) {
  let st = null;

  function start() {
    if (st) return;
    const n = Math.max(4, Math.round(E.aspect * 5)), k = Math.max(.62, Math.min(1, E.aspect * 1.5));
    const hands = [];
    for (let i = 0; i < n; i++) {
      const near = Math.random();
      hands.push({
        x: (i + .5 + (Math.random() - .5) * .6) / n * E.aspect, s: mix(.058, .1, near) * k,
        rate: 3 + Math.random() * 2.2, ph: Math.random(), delay: Math.random() * .7,
        h: mix(.2, .05, near) + Math.random() * .05, col: SLEEVE[Math.floor(Math.random() * SLEEVE.length)],
        cuff: Math.floor(Math.random() * 4), ring: Math.random() < .3 ? (Math.random() < .5 ? -1 : 1) : 0,
        lead: Math.random() - .5, skew: (Math.random() - .5) * .22,
      });
    }
    hands.sort((a, b) => a.s - b.s);
    st = { t: 0, dur: 4.5 + Math.random() * 4, hands };
  }

  function update(dt) {
    if (!st) return;
    st.t += dt;
    if (st.t > st.dur + 1.2) st = null;
  }

  function draw(ctx) {
    if (!st) return;
    for (const h of st.hands) {
      const up = smooth(h.delay, h.delay + .45, st.t) * (1 - smooth(st.dur + h.delay * .5, st.dur + .5 + h.delay * .5, st.t));
      if (up <= 0) continue;
      const u = h.ph + st.t * h.rate, s = h.s;
      // a clap strikes and springs back; it does not swing
      const open = Math.pow(Math.abs(Math.sin(u * PI)), .75);
      const y = 1 - h.h - (1 - open) * s * .12 + Math.sin(st.t * 1.3 + h.ph * 9) * s * .06 + (1 - up) * (h.h + 2.5 * s);
      const turn = mix(.48, .86, open);
      for (const side of h.lead < 0 ? [1, -1] : [-1, 1]) {
        const wx = h.x + side * s * (.24 + .62 * open * (1 + side * h.lead * .6));
        const wy = y + side * h.skew * s * 1.5;
        const arm = -side * Math.atan(.2 + .2 * open) + h.skew * .5;
        ctx.save();
        ctx.translate(wx, wy); ctx.rotate(arm); ctx.scale(-side * s, s);
        sleeve(ctx, h);
        ctx.restore();
        ctx.save();
        ctx.translate(wx, wy); ctx.rotate(arm * .4 + side * .3 * open + h.skew); ctx.scale(-side * s * turn, s);
        hand(ctx, open, h.ring === side);
        ctx.restore();
        ctx.save();
        ctx.translate(wx, wy); ctx.rotate(arm); ctx.scale(-side * s, s);
        cuff(ctx, h);
        ctx.restore();
      }
      if (open < .3 && up > .9) {
        const r = 1 - open / .3, cx = h.x + h.skew * s * 1.6, cy = y - s * 1.9;
        ctx.strokeStyle = INK; ctx.lineWidth = s * .05; ctx.lineCap = 'round';
        ctx.beginPath();
        for (const a of [-.9, -.3, .3, .9]) {
          const sx = Math.sin(a), sy = -Math.cos(a);
          ctx.moveTo(cx + sx * s * (.2 + .25 * r), cy + sy * s * (.2 + .25 * r));
          ctx.lineTo(cx + sx * s * (.3 + .5 * r), cy + sy * s * (.3 + .5 * r));
        }
        ctx.stroke();
      }
    }
  }

  return { start, update, draw, get active() { return !!st; } };
}

// Applause, for no reason that anyone could give.
const SLEEVE = ['#2b2b33', '#5a2d2d', '#2d4a5a', '#4a4a2d', '#3d2d5a', '#22201f'];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createOvation(E) {
  let st = null;

  function start() {
    if (st) return;
    const n = Math.max(4, Math.round(E.aspect * 6));
    const hands = [];
    for (let i = 0; i < n; i++) {
      hands.push({
        x: (i + .5 + (Math.random() - .5) * .5) / n * E.aspect, s: .05 + Math.random() * .03,
        rate: 3 + Math.random() * 2.2, ph: Math.random() * 6, delay: Math.random() * .7,
        h: .08 + Math.random() * .14, col: SLEEVE[Math.floor(Math.random() * SLEEVE.length)],
      });
    }
    st = { t: 0, dur: 4.5 + Math.random() * 4, hands };
  }

  function update(dt) {
    if (!st) return;
    st.t += dt;
    if (st.t > st.dur + 1.2) st = null;
  }

  function hand(ctx, col) {
    ctx.fillStyle = col;
    ctx.fillRect(-.3, .5, .6, 8);
    ctx.fillStyle = '#fbfaf5'; ctx.strokeStyle = '#141312'; ctx.lineWidth = .07; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(.3, .02, .15, .3, -.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -.05, .38, .58, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-.38, .42, .76, .2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for (const x of [-.14, .02, .18]) { ctx.moveTo(x, -.56); ctx.lineTo(x, -.28); }
    ctx.stroke();
  }

  function draw(ctx) {
    if (!st) return;
    for (const h of st.hands) {
      const up = smooth(h.delay, h.delay + .45, st.t) * (1 - smooth(st.dur + h.delay * .5, st.dur + .5 + h.delay * .5, st.t));
      if (up <= 0) continue;
      const ph = h.ph + st.t * h.rate * 6.283;
      const open = .5 + .5 * Math.cos(ph);
      const y = 1 + h.s * 1.3 - up * (h.h + h.s * 1.3) - (1 - open) * h.s * .08;
      const gap = h.s * (.2 + .8 * open);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(h.x + side * gap, y);
        ctx.scale(-side * h.s, h.s);
        ctx.rotate(-.12 - .3 * open);
        hand(ctx, h.col);
        ctx.restore();
      }
      if (open < .12) {
        ctx.strokeStyle = '#141312'; ctx.lineWidth = h.s * .06; ctx.lineCap = 'round';
        ctx.beginPath();
        for (const a of [-.7, 0, .7]) {
          const sx = Math.sin(a), sy = -Math.cos(a);
          ctx.moveTo(h.x + sx * h.s * .85, y + sy * h.s * .85);
          ctx.lineTo(h.x + sx * h.s * 1.15, y + sy * h.s * 1.15);
        }
        ctx.stroke();
      }
    }
  }

  return { start, update, draw, get active() { return !!st; } };
}

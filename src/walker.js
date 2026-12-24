// A stick creature trying to cross the screen. Its gait is evolved in the background,
// a few hidden attempts a second, and the best one so far is kept between visits.
const REST = [[0, -1.9], [-.45, -1], [.45, -1], [-.5, 0], [.5, 0]];
const SPR = [[0, 1, 0], [0, 2, 0], [1, 2, 0], [1, 3, 1], [2, 4, 1], [1, 4, 1], [2, 3, 1], [0, 3, 1], [0, 4, 1]];
const M = SPR.filter(s => s[2]).length;
const LEN = SPR.map(([a, b]) => Math.hypot(REST[a][0] - REST[b][0], REST[a][1] - REST[b][1]));
const H = 1 / 90, KEY = 'w1';

const fresh = () => { const g = []; for (let i = 0; i < M; i++) g.push(Math.random() * .3, Math.random() * 6.28); g.push(4 + Math.random() * 5); return g; };
function mutate(g) {
  const n = g.slice(), big = Math.random() < .15 ? 3 : 1;
  for (let i = 0; i < n.length; i++) {
    if (Math.random() > .35) continue;
    const r = (Math.random() + Math.random() + Math.random() - 1.5) * big;
    if (i === n.length - 1) n[i] = Math.max(2, Math.min(11, n[i] + r * 1.5));
    else if (i % 2) n[i] += r * 1.2;
    else n[i] = Math.max(0, Math.min(.38, n[i] + r * .12));
  }
  return n;
}

function body() { return { p: REST.map(q => q.slice()), q: REST.map(q => q.slice()), t: 0 }; }
function step(b, g) {
  b.t += H;
  for (let i = 0; i < 5; i++) {
    const p = b.p[i], q = b.q[i];
    const vx = (p[0] - q[0]) * .995, vy = (p[1] - q[1]) * .995 + 9 * H * H;
    q[0] = p[0]; q[1] = p[1];
    p[0] += vx; p[1] += vy;
  }
  for (let it = 0; it < 4; it++) {
    let m = 0;
    for (let s = 0; s < SPR.length; s++) {
      const [a, c, mus] = SPR[s];
      let L = LEN[s], k = 1;
      if (mus) { L *= 1 + g[m * 2] * Math.sin(g[g.length - 1] * b.t + g[m * 2 + 1]); m++; k = .7; }
      const A = b.p[a], C = b.p[c];
      const dx = C[0] - A[0], dy = C[1] - A[1], d = Math.hypot(dx, dy) || 1e-6;
      const f = (d - L) / d * .5 * k;
      A[0] += dx * f; A[1] += dy * f; C[0] -= dx * f; C[1] -= dy * f;
    }
    for (let i = 0; i < 5; i++) {
      const p = b.p[i];
      if (p[1] > 0) { p[1] = 0; b.q[i][0] = p[0] - (p[0] - b.q[i][0]) * .15; }
    }
  }
}
const cx = b => (b.p[0][0] + b.p[1][0] + b.p[2][0]) / 3;
function trial(g) {
  const b = body();
  for (let i = 0; i < 540; i++) step(b, g);
  const x = cx(b);
  return Number.isFinite(x) ? x - Math.max(0, b.p[0][1] + 1) * .5 : -99;
}

export function createWalker(E) {
  let best = fresh(), score = -99, tries = 0;
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.g.length === best.length) { best = s.g; score = s.s; tries = s.n; }
  } catch (e) {}
  if (score === -99) score = trial(best);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ g: best, s: score, n: tries })); } catch (e) {} };

  const S = .03;
  let live = body(), gene = best, acc = 0, think = 0, stuck = 0, mark = 0, on = false, iconT = 0;
  const icon = document.createElement('canvas');
  icon.width = icon.height = 32;
  const ic = icon.getContext('2d');
  const link = document.getElementById('i');

  function start() { on = true; }

  function restart() { live = body(); gene = best; stuck = 0; mark = 0; }

  function update(dt) {
    // evolution carries on whether or not anyone is looking at it
    think += dt;
    if (think > .3) {
      think = 0;
      const g = mutate(best), s = trial(g);
      tries++;
      if (s > score) { best = g; score = s; save(); }
    }
    if (!on) return;
    acc = Math.min(.1, acc + dt);
    while (acc >= H) { step(live, gene); acc -= H; }
    const x = cx(live);
    stuck += dt;
    if (x > mark + .4) { mark = x; stuck = 0; }
    if (x * S > E.aspect + .1) { E.cheer && E.cheer(); restart(); }
    else if (stuck > 4 || !Number.isFinite(x)) restart();

    iconT += dt;
    if (iconT > .4 && link) {
      iconT = 0;
      ic.clearRect(0, 0, 32, 32);
      ic.fillStyle = '#f4f1e8'; ic.fillRect(0, 0, 32, 32);
      ic.fillStyle = '#b9b2a0'; ic.fillRect(0, 27, 32, 5);
      ic.save(); ic.translate(16, 27); ic.scale(9.5, 9.5); ic.translate(-x, 0);
      figure(ic, .2, false);
      ic.restore();
      link.href = icon.toDataURL();
    }
  }

  function figure(ctx, w, outline) {
    const P = live.p;
    const path = () => {
      ctx.beginPath();
      for (const [a, b] of SPR.slice(0, 5)) { ctx.moveTo(P[a][0], P[a][1]); ctx.lineTo(P[b][0], P[b][1]); }
      ctx.stroke();
    };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (outline) { ctx.strokeStyle = '#fff'; ctx.lineWidth = w * 2.2; path(); }
    ctx.strokeStyle = '#111'; ctx.lineWidth = w; path();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = w * .8;
    ctx.beginPath(); ctx.arc(P[0][0], P[0][1] - .3, .42, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(P[0][0] + .16, P[0][1] - .36, .09, 0, 7); ctx.fill();
  }

  function draw(ctx) {
    if (!on) return;
    ctx.save();
    ctx.translate(.05, .997); ctx.scale(S, S);
    figure(ctx, .13, true);
    ctx.restore();
  }

  return { start, update, draw, get active() { return on; } };
}

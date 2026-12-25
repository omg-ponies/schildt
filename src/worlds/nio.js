// Nio. Chapter nine, the way someone would have animated it in a slide program around 1998:
// clip art, word art, autoshapes, and every motion effect in the menu. It is long and it is
// in a hurry. A tap is the clicker and jumps to the next part. It ends on a black slide.
// The pictures in ./nio/ are public-domain clip art; a picture that is missing is shown the
// way a slide program shows a missing picture. The words are from the 1611 translation.
// Dev: ?at=<part number> starts there, ?names writes on each missing picture what it is.
import { loop } from '../kit.js';

const PICS = ['angel', 'angel2', 'star', 'key', 'well', 'furnace', 'sun', 'hopper', 'hopper2', 'scorpion',
  'horse', 'crown', 'face', 'hair', 'lion', 'teeth', 'armor', 'chariot', 'tree', 'man1', 'man2', 'man3',
  'river', 'hourglass', 'clock', 'knight', 'flame', 'snake', 'gold', 'idol', 'knife', 'witch', 'heart',
  'thief', 'reaper', 'crowd'];

const TAU = Math.PI * 2;
const cl = x => Math.max(0, Math.min(1, x));
const E = (t, a, b) => cl((t - a) / (b - a));
const back = e => e >= 1 ? 1 : 1 + 2.7 * Math.pow(e - 1, 3) + 1.7 * Math.pow(e - 1, 2);
const mix = (a, b, e) => a + (b - a) * e;
const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const SERIF = '"Times New Roman", Times, serif';
const FAT = 'Impact, "Arial Black", "HelveticaNeue-CondensedBlack", "Arial Narrow", sans-serif';
const COMIC = '"Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive';

export async function mount(host, ctx) {
  const cv = document.createElement('canvas'), old = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  host.append(cv);
  const g = cv.getContext('2d'), og = old.getContext('2d');
  const ac = new AbortController();
  const names = ctx.params.has('names');
  const pics = {};
  await Promise.race([
    Promise.all(PICS.map(n => new Promise(res => {
      const im = new Image();
      im.onload = () => { pics[n] = im; res(); };
      im.onerror = res;
      im.src = new URL(`./nio/${n}.png`, import.meta.url).href;
    }))),
    new Promise(res => setTimeout(res, 4000)),
  ]);

  let W = 0, H = 0, s = 1, cx = 0, cy = 0, ax = 1, ay = 1, tall = false, now = 0;
  function fit() {
    const dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(1, 1800 / (Math.max(innerWidth, innerHeight) * dpr));
    const w = Math.round(innerWidth * dpr * k), h = Math.round(innerHeight * dpr * k);
    if (w !== W || h !== H) { W = cv.width = old.width = w; H = cv.height = old.height = h; }
    // the middle square is where things are composed; 1 is half of its side
    s = Math.min(W, H) / 2 * (H > W ? 1 : .96); cx = W / 2; cy = H / 2; ax = W / 2 / s; ay = H / 2 / s; tall = H > W * 1.15;
  }

  // ---- what a slide program has in its menus ----
  function grad(c, dir = 0) {
    const gr = dir === 1 ? g.createLinearGradient(0, 0, W, H) : dir === 2 ? g.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) / 2) : g.createLinearGradient(0, 0, 0, H);
    c.forEach((k, i) => gr.addColorStop(i / (c.length - 1), k));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function broken(w, h, n) {
    g.fillStyle = '#fff'; g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = '#8a8a8a'; g.lineWidth = Math.max(1, s * .004); g.strokeRect(-w / 2, -h / 2, w, h);
    const k = Math.min(w, h) * .2, x = -w / 2 + k * .35, y = -h / 2 + k * .35;
    g.strokeRect(x, y, k, k);
    g.strokeStyle = '#d21f1f'; g.lineWidth = k * .18; g.lineCap = 'square';
    g.beginPath(); g.moveTo(x + k * .25, y + k * .25); g.lineTo(x + k * .75, y + k * .75); g.moveTo(x + k * .75, y + k * .25); g.lineTo(x + k * .25, y + k * .75); g.stroke();
    if (names) { g.fillStyle = '#555'; g.font = `${Math.max(9, Math.min(w, h) * .2)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, h * .12); }
  }
  // a picture, h high, centred on x, y
  function I(n, x, y, h, o = {}) {
    const im = pics[n], hh = h * s, ww = hh * (im ? im.naturalWidth / im.naturalHeight : 1);
    g.save(); g.translate(cx + x * s, cy + y * s);
    if (o.r) g.rotate(o.r);
    g.scale((o.fx ? -1 : 1) * (o.sx ?? 1), o.sy ?? 1);
    if (o.a != null) g.globalAlpha *= o.a;
    if (im) g.drawImage(im, -ww / 2, -hh / 2, ww, hh); else broken(ww, hh, n);
    g.restore();
  }
  const WORD = {
    rainbow: { f: FAT, c: ['#ff2a1a', '#ffb000', '#ffee00', '#28c81e', '#1a6cff', '#8a22d8'], line: '#000', sh: 'rgba(0,0,0,.45)' },
    gold: { f: SERIF, w: 'bold', c: ['#fff9b0', '#ffc400', '#a85a00'], line: '#4a2600', sh: 'rgba(0,0,0,.5)' },
    blue: { f: FAT, c: ['#bfe4ff', '#2a66e8', '#001c7a'], line: '#00124f', deep: '#000c40' },
    fire: { f: FAT, c: ['#fff200', '#ff8a00', '#d40000'], line: '#000', sh: 'rgba(0,0,0,.5)' },
    grey: { f: FAT, c: ['#e8e8e8', '#8f8f8f', '#3c3c3c'], line: '#000', sh: 'rgba(0,0,0,.4)' },
    plain: { f: SERIF, w: 'bold', c: ['#000', '#000'] },
    white: { f: SERIF, w: 'bold', c: ['#fff', '#fff'], sh: 'rgba(0,0,0,.6)' },
    comic: { f: COMIC, w: 'bold', c: ['#ffef3a', '#ffef3a'], line: '#000', sh: 'rgba(0,0,0,.5)' },
  };
  // word art: size is the letter height, o.w the widest it may be (it is squeezed to fit, as word art is)
  function T(str, x, y, size, st = 'rainbow', o = {}) {
    const S = WORD[st], px = Math.max(6, size * s);
    g.save(); g.translate(cx + x * s, cy + y * s);
    if (o.r) g.rotate(o.r);
    if (o.a != null) g.globalAlpha *= o.a;
    g.font = `${S.w || ''} ${px}px ${S.f}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const w = g.measureText(str).width, mw = (o.w ?? ax * 1.86) * s, k = w > mw ? mw / w : 1;
    g.scale(k * (o.sx ?? 1), o.sy ?? 1);
    const gr = g.createLinearGradient(0, -px * .5, 0, px * .5);
    S.c.forEach((c, i) => gr.addColorStop(i / (S.c.length - 1), c));
    let pen = -w / 2, i = 0;
    for (const ch of o.wave ? [...str] : [str]) {
      const dy = o.wave ? Math.sin(now * 5 + i * .7) * px * o.wave : 0;
      if (S.deep) { g.fillStyle = S.deep; for (let d = 6; d > 0; d--) g.fillText(ch, pen + d * px * .012, dy + d * px * .012); }
      else if (S.sh) { g.fillStyle = S.sh; g.fillText(ch, pen + px * .06, dy + px * .06); }
      if (S.line) { g.strokeStyle = S.line; g.lineWidth = px * .07; g.strokeText(ch, pen, dy); }
      g.fillStyle = gr; g.fillText(ch, pen, dy);
      pen += g.measureText(ch).width; i++;
    }
    g.restore();
  }
  function shape(fill, line = '#000', lw = .008) { if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw * s; g.lineJoin = 'miter'; g.stroke(); } }
  function oval(x, y, rx, ry, fill, line) { g.beginPath(); g.ellipse(cx + x * s, cy + y * s, Math.abs(rx) * s, Math.abs(ry) * s, 0, 0, TAU); shape(fill, line); }
  function box(x, y, w, h, fill, line) { g.beginPath(); g.rect(cx + (x - w / 2) * s, cy + (y - h / 2) * s, w * s, h * s); shape(fill, line); }
  function arrow(x0, y0, x1, y1, w, fill) {
    const L = Math.hypot(x1 - x0, y1 - y0), hd = Math.min(L * .5, w * 1.5);
    g.save(); g.translate(cx + x0 * s, cy + y0 * s); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.scale(s, s);
    g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(L - hd, -w / 2); g.lineTo(L - hd, -w); g.lineTo(L, 0); g.lineTo(L - hd, w); g.lineTo(L - hd, w / 2); g.lineTo(0, w / 2); g.closePath();
    g.restore(); shape(fill);
  }
  function burst(x, y, r, fill, n = 12, rot = 0) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, q = r * (i % 2 ? .55 + rnd(i, n) * .12 : .85 + rnd(i, 3) * .3); g.lineTo(cx + (x + Math.cos(a) * q) * s, cy + (y + Math.sin(a) * q) * s); }
    g.closePath(); shape(fill);
  }
  function callout(x, y, w, h, tx, ty) {
    const X = cx + x * s, Y = cy + y * s, a = w * s / 2, b = h * s / 2, r = Math.min(a, b) * .5;
    g.beginPath(); g.moveTo(X - a + r, Y - b); g.lineTo(X + a - r, Y - b); g.quadraticCurveTo(X + a, Y - b, X + a, Y - b + r); g.lineTo(X + a, Y + b - r); g.quadraticCurveTo(X + a, Y + b, X + a - r, Y + b);
    g.lineTo(X + a * .1, Y + b); g.lineTo(cx + tx * s, cy + ty * s); g.lineTo(X - a * .3, Y + b);
    g.lineTo(X - a + r, Y + b); g.quadraticCurveTo(X - a, Y + b, X - a, Y + b - r); g.lineTo(X - a, Y - b + r); g.quadraticCurveTo(X - a, Y - b, X - a + r, Y - b); g.closePath(); shape('#fff');
  }
  function tick(x, y, r, e = 1, col = '#12a012') {
    const pts = [[-.5, 0], [-.15, .4], [.55, -.5]];
    g.save(); g.translate(cx + x * s, cy + y * s); g.scale(r * s, r * s); g.lineCap = g.lineJoin = 'round';
    for (const [c, lw] of [['#000', .34], [col, .22]]) {
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      const a = cl(e * 2), b = cl(e * 2 - 1);
      g.lineTo(mix(pts[0][0], pts[1][0], a), mix(pts[0][1], pts[1][1], a));
      if (b > 0) g.lineTo(mix(pts[1][0], pts[2][0], b), mix(pts[1][1], pts[2][1], b));
      g.strokeStyle = c; g.lineWidth = lw; g.stroke();
    }
    g.restore();
  }
  function cross(x, y, r) {
    g.save(); g.translate(cx + x * s, cy + y * s); g.scale(r * s, r * s); g.lineCap = 'round';
    for (const [c, lw] of [['#000', .34], ['#e01010', .22]]) { g.beginPath(); g.moveTo(-.45, -.45); g.lineTo(.45, .45); g.moveTo(.45, -.45); g.lineTo(-.45, .45); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); }
    g.restore();
  }
  function sign(x, y, r, kind) {   // + and =
    if (kind === '=') { box(x, y - r * .45, r * 2, r * .5, '#fff'); box(x, y + r * .45, r * 2, r * .5, '#fff'); return; }
    box(x, y, r * 2, r * .5, '#fff'); box(x, y, r * .5, r * 2, '#fff'); box(x, y, r * 1.96, r * .46, '#fff', null);
  }
  function pie(x, y, r, pull, pa = 0) {
    const a0 = -Math.PI / 2 + pa, a1 = a0 + TAU / 3, mid = (a0 + a1) / 2;
    const X = cx + x * s, Y = cy + y * s, R = r * s;
    g.beginPath(); g.ellipse(X + R * .06, Y + R * .1, R, R, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill();
    g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, R, a1, a0 + TAU); g.closePath(); shape('#2f62d8');
    const px = X + Math.cos(mid) * R * pull, py = Y + Math.sin(mid) * R * pull;
    g.beginPath(); g.moveTo(px, py); g.arc(px, py, R, a0, a1); g.closePath(); shape('#e21b1b');
    return [x + Math.cos(mid) * r * (pull + .6), y + Math.sin(mid) * r * (pull + .6)];
  }
  function sheet(x, y, h, top, big, r = 0, sy = 1) {   // a leaf of a wall calendar
    g.save(); g.translate(cx + x * s, cy + y * s); g.rotate(r); g.scale(1, sy);
    const hh = h * s, ww = hh * .82;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-ww / 2 + hh * .04, -hh / 2 + hh * .04, ww, hh);
    g.fillStyle = '#fff'; g.fillRect(-ww / 2, -hh / 2, ww, hh); g.fillStyle = '#d81e1e'; g.fillRect(-ww / 2, -hh / 2, ww, hh * .26);
    g.strokeStyle = '#000'; g.lineWidth = Math.max(1, s * .006); g.strokeRect(-ww / 2, -hh / 2, ww, hh);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff'; g.font = `bold ${hh * .15}px Arial, sans-serif`; g.fillText(top, 0, -hh * .365, ww * .92);
    g.fillStyle = '#000'; g.font = `bold ${hh * .52}px Arial, sans-serif`; g.fillText(big, 0, hh * .16, ww * .9);
    g.restore();
  }
  function smoke(x, y, n, spread, rise, size, seed = 0, col = '#9c9c9c') {
    for (let i = 0; i < n; i++) {
      const life = (now * (.22 + rnd(i, seed) * .2) + rnd(i, seed + 1)) % 1;
      const r = size * (.35 + life * 1.1) * (.7 + rnd(i, seed + 2) * .6);
      oval(x + (rnd(i, seed + 3) - .5) * spread * (.2 + life), y - life * rise, r * 1.25, r, i % 3 ? col : '#c4c4c4', '#000');
    }
  }
  // the thing itself: a horse, and on it everything verses 7 to 10 list, p parts so far
  const PART = [['hair', .39, -.36, .36, .1], ['face', .4, -.31, .22, .1], ['crown', .4, -.56, .17, -.12], ['teeth', .53, -.2, .12, .2], ['armor', .17, .0, .34, 0], ['scorpion', -.6, -.16, .4, .5]];
  function beast(x, y, h, p = 6, o = {}) {
    const f = o.fx ? -1 : 1;
    I(o.body || 'horse', x, y, h, { fx: o.fx, r: o.r });
    for (let i = 0; i < PART.length && i < p; i++) {
      const [n, px, py, ph, pr] = PART[i], e = back(cl(p - i)), far = (1 - e) * 2.4, a = i * 2.2 + 1;
      I(n, x + f * px * h + Math.cos(a) * far, y + py * h + Math.sin(a) * far, ph * h, { r: f * pr + (1 - e) * 5, fx: o.fx ? i !== 5 : i === 5 });
    }
  }
  const bob = (i, amp = .02, sp = 9) => Math.abs(Math.sin(now * sp + i * 1.7)) * -amp;

  // ---- the chapter ----
  const parts = [
    // 1  and the fifth angel sounded, and I saw a star fall from heaven unto the earth
    [5, t => {
      grad(['#001a6e', '#2a63d6', '#9ad0ff']);
      const e = back(E(t, 0, .7));
      I('angel', mix(-ax - .6, -.42, e), -.18 + Math.sin(now * 3) * .04, .78, { r: (1 - e) * -6 });
      for (let i = 0; i < 4; i++) { const q = (t * 1.6 + i / 4) % 1; if (t > .7) { g.beginPath(); g.arc(cx + (-.05) * s, cy - .3 * s, (.1 + q * .5) * s, -.6, .6); g.strokeStyle = `rgba(255,255,255,${1 - q})`; g.lineWidth = s * .02; g.stroke(); } }
      T('5', .5, -.2, .9 * back(E(t, .5, 1)), 'gold', { r: Math.sin(now * 4) * .5, w: .8 });
      T('AND THE FIFTH ANGEL SOUNDED', 0, -ay + .2, .2, 'rainbow', { wave: .08 });
      const f = E(t, 2.3, 3.2), y = mix(-ay - .3, ay - .32, f * f) - Math.abs(Math.sin(E(t, 3.2, 5) * 9)) * .3 * (1 - E(t, 3.2, 5));
      if (t > 3.2 && t < 3.7) burst(mix(ax, .15, f), ay - .3, .5, '#ffe21a', 14, t);
      I('star', mix(ax + .3, .15, f), y, .34, { r: t * 7 });
    }],
    // 2  and to him was given the key of the bottomless pit
    [4.5, t => {
      grad(['#7fc6ff', '#d9f0ff', '#5a8a2a', '#3b2a12']);
      I('star', -.5, ay - .35 + bob(0, .05, 6), .36);
      const e = E(t, .3, 1.5);
      I('key', mix(.2, -.38, e), mix(-ay - .3, ay - .62, e), .34, { sx: Math.cos(t * 14 * (1 - e)), r: -.6 });
      T('THE KEY', 0, -ay + .22, .26, 'blue', { sx: back(E(t, 0, .5)) });
      T('OF THE BOTTOMLESS PIT', 0, -ay + .5, .17, 'blue', { a: E(t, .8, 1) });
      if (t > 1.9) arrow(-.2, ay - .5, mix(-.2, .22, E(t, 1.9, 2.3)), ay - .5, .09, '#ff2a1a');
      I('well', .58, ay - .5, .62 * back(E(t, 2.3, 2.9)));
    }],
    // 3  and there arose a smoke out of the pit, as the smoke of a great furnace
    [6, t => {
      grad(['#8fd0ff', '#e6f5ff', '#5a8a2a', '#3b2a12']);
      I('sun', ax - .42, -ay + .44, .6, { r: Math.sin(now) * .1 });
      I('well', 0, ay - .42, .66);
      smoke(0, ay - .7, Math.floor(t * 9) + 2, 2.6, ay * 2.1, .2 + t * .05, 1);
      g.fillStyle = `rgba(20,20,24,${E(t, 2, 6) * .6})`; g.fillRect(0, 0, W, H);
      const e = back(E(t, 1.2, 1.7)), y = -ay + (tall ? .95 : .36);
      I('well', -ax + .3, y, .3 * e); sign(-ax + .58, y, .07 * e, '='); I('furnace', -ax + .92, y, .34 * e);
      T('AS THE SMOKE OF A GREAT FURNACE', 0, .1, .15, 'grey', { a: E(t, 2.4, 2.8), wave: .05 });
      T('DARKENED', 0, .42, .3, 'grey', { a: E(t, 4, 4.4), sx: mix(3, 1, E(t, 4, 4.6)) });
    }],
    // 4  and there came out of the smoke locusts upon the earth
    [6, t => {
      grad(['#2c2c30', '#77777c', '#3a3a3a'], 2);
      smoke(0, ay, 14, ax * 2.4, ay * 2, .34, 4, '#6b6b6b');
      for (let i = 0; i < 90; i++) {
        const t0 = rnd(i, 1) * 2.2, e = t < t0 ? -1 : ((t - t0) * (.35 + rnd(i, 2) * .4)) % 1.25, a = rnd(i, 3) * TAU, d = e * 2.4;
        if (e < 0) continue;
        I(i % 5 ? 'hopper' : 'hopper2', Math.cos(a) * d * ax * .8, ay * .3 + Math.sin(a) * d * ay * .8 + Math.sin(now * 12 + i) * .03, .1 + e * .32, { r: Math.sin(now * 8 + i) * .3, fx: Math.cos(a) < 0 });
      }
      T('LOCUSTS', 0, -ay + .3, .42 * back(E(t, .4, .9)), 'fire', { wave: .1 });
      const e = back(E(t, 3.3, 3.9));
      if (e > 0) { sign(-.52, .32, .12 * e, '='); I('scorpion', mix(ax + .5, .2, e), .32, .6, { r: Math.sin(now * 10) * .08 }); T('POWER', .2, .78, .2, 'rainbow', { a: E(t, 3.8, 4), w: 1.2 }); I('hopper', -.92, .32, .4); }
    }],
    // 5  not hurt the grass, neither any green thing, neither any tree; but only those men
    [6.5, t => {
      grad(['#ffffff', '#fff7c2']);
      const A = tall ? [0, -ay * .52] : [-ax * .5, .05], B = tall ? [0, ay * .45] : [ax * .46, .05];
      box(A[0], A[1] + .42, ax * (tall ? 1.7 : .8), .16, '#2fae2f');
      I('tree', A[0], A[1] - .05, .9 * back(E(t, 0, .5)));
      for (let i = 0; i < 5; i++) { const q = E(t, .6 + i * .15, 1.3 + i * .15); I('hopper', A[0] + mix(1.6, .5, q) * (i % 2 ? 1 : -1), A[1] - .4 + i * .16 + Math.sin(now * 20 + i) * .02, .16, { fx: i % 2 === 0 }); }
      if (t > 1.5) tick(A[0], A[1], .55, E(t, 1.5, 1.9));
      T('NOT HURT', A[0], A[1] - .62, .16, 'plain', { a: E(t, 1.7, 1.8), w: ax * .85 });
      const men = ['man1', 'man2', 'man3'];
      men.forEach((m, i) => {
        const x = B[0] + (i - 1) * .52, e = back(E(t, 2.2 + i * .25, 2.7 + i * .25)), hit = i !== 1 && t > 4.4;
        I(m, x + (hit ? Math.sin(now * 50) * .012 : 0), B[1] + .08, .78 * e);
        if (i === 1 && t > 3.2) burst(x, B[1] - .2, .11 * back(E(t, 3.2, 3.5)), '#ffd21a', 16, now);
        if (i !== 1 && t > 3.6) arrow(x, B[1] - .78, x, mix(B[1] - .78, B[1] - .4, E(t, 3.6, 3.9)), .09, '#e21b1b');
        if (hit) for (let k = 0; k < 4; k++) I('hopper', x + Math.cos(now * 7 + k * 1.6 + i) * .22, B[1] + Math.sin(now * 9 + k * 2.1) * .3, .15, { fx: k % 2 });
      });
      T('ONLY THOSE MEN', B[0], B[1] + .62, .15, 'plain', { a: E(t, 3.6, 3.7), w: ax * .9 });
    }],
    // 6  that they should be tormented five months
    [5.5, t => {
      grad(['#ff9a2a', '#ffe38a', '#ff5a1a'], 1);
      for (let i = 0; i < 5; i++) {
        const e = E(t, .2 + i * .42, .55 + i * .42);
        if (e > 0) sheet((i - 2) * (tall ? .38 : .5), -ay + (tall ? .9 : .62) + (i % 2) * .06, tall ? .42 : .5, 'MONTH', String(i + 1), (rnd(i, 7) - .5) * .25, Math.abs(Math.cos((1 - e) * 7)));
      }
      T('FIVE MONTHS', 0, -ay + .2, .22, 'rainbow', { wave: .07 });
      const y = tall ? .35 : ay - .62, k = tall ? 1.5 : 1, jab = Math.max(0, Math.sin(now * 9));
      I('man2', -.2 + (jab > .8 ? Math.sin(now * 60) * .02 : 0), y, .8 * k);
      I('scorpion', .5 - jab * .34, y + .14 * k - jab * .1, .46 * k, { fx: true, r: -jab * .3 });
      if (jab > .86) burst(.02, y - .05, .2, '#ffe21a', 10, now * 3);
    }],
    // 7  and in those days shall men seek death, and shall not find it
    [5, t => {
      grad(['#101018', '#3a2a5c', '#16161c']);
      const lap = t * (.42 + t * .05), x = (lap % 1) * (ax * 2 + 3) - ax - .6, flip = Math.floor(lap) % 2 === 1, d = flip ? -1 : 1;
      I('reaper', x * d, .1 + bob(0, .07, 13), .78, { fx: flip });
      ['man1', 'man3', 'man2'].forEach((m, i) => I(m, (x - .75 - i * .42) * d, .2 + bob(i + 1, .09, 15), .56, { fx: flip, r: d * .12 }));
      T('DEATH SHALL FLEE FROM THEM', 0, -ay + .26, .17, 'comic', { r: Math.sin(now * 2) * .04 });
    }],
    // 8  and the shapes of the locusts were like unto horses prepared unto battle
    [9.5, t => {
      grad(['#ffffff', '#dfe9ff']);
      const p = t < .9 ? 0 : Math.min(6, (t - .9) / 1.05), k = Math.min(5, Math.floor(p));
      T('THE SHAPES OF THE LOCUSTS', 0, -ay + .18, .15, 'plain');
      box(0, -ay + .31, ax * 1.5, .012, '#1a3fb0', null);
      const hy = tall ? .05 : .1, h = (tall ? 1.42 : 1.2) * back(E(t, 0, .6));
      if (t > 7.4) for (let i = 0; i < 5; i++) I('chariot', ((t - 7.4) * 2.2 + i * .9) % (ax * 2 + 2) - ax - 1, ay - .22 - (i % 2) * .16, .34);
      beast(-.08, hy, h, p);
      const LAB = ['HAIR AS THE HAIR OF WOMEN', 'FACES OF MEN', 'CROWNS LIKE GOLD', 'TEETH OF LIONS', 'BREASTPLATES OF IRON', 'TAILS LIKE UNTO SCORPIONS'];
      if (t > .9 && t < 7.4) T(LAB[k], 0, ay - .3, .17, ['rainbow', 'blue', 'gold', 'fire', 'grey', 'rainbow'][k], { sx: back(cl((p - k) * 3)) });
      if (k === 3 && t < 7.4) I('lion', ax - .4, ay - (tall ? 1.1 : .75), .5 * back(cl((p - 3) * 2)), { r: Math.sin(now * 6) * .1 });
      if (t > 7.4) T('AS THE SOUND OF CHARIOTS', 0, ay - .62, .15, 'fire', { wave: .12 });
    }],
    // 9  and they had a king over them, whose name in the Hebrew tongue is Abaddon
    [5.5, t => {
      grad(['#2a0000', '#c01010', '#1a0000'], 2);
      for (let i = 0; i < 16; i++) beast(((i * .61 + t * .5) % (ax * 2 + 1.4)) - ax - .7, ay - .2 - (i % 4) * .2 + bob(i, .03), .3 + (i % 4) * .03);
      const kh = tall ? 1.35 : .95;
      beast(-.05, -.02 + bob(0, .03, 5), kh * back(E(t, 0, .6)));
      I('crown', -.05 + kh * .4, -.02 - kh * .74 + bob(0, .03, 5), kh * .38 * back(E(t, .8, 1.3)), { r: -.1 });
      T('ABADDON', mix(-ax * 2.5, 0, back(E(t, 1.3, 1.9))), -ay + .26, .3, 'gold');
      T('APOLLYON', mix(ax * 2.5, 0, back(E(t, 2.6, 3.2))), ay - .3, .3, 'fire', { wave: .06 });
    }],
    // 10  one woe is past; and, behold, there come two woes more hereafter
    [3.6, t => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      T('ONE WOE IS PAST', 0, -.62, .2, 'plain');
      box(0, -.45, 1.7, .012, '#1a3fb0', null);
      for (let i = 0; i < 3; i++) {
        const y = -.18 + i * .3;
        box(-.5, y, .16, .16, '#fff'); T('WOE', .05, y, .2, 'plain', { w: .8 });
        if (i === 0 && t > .8) tick(-.48, y - .02, .2, E(t, .8, 1.1));
      }
    }],
    // 11  and the sixth angel sounded, and I heard a voice from the four horns of the golden altar
    [5, t => {
      grad(['#3a0a6e', '#7a3ad6', '#ffb0e8']);
      I('angel2', mix(ax + .6, .55, back(E(t, 0, .7))), -.3, .8, { sx: Math.cos((1 - E(t, 0, .7)) * 9), fx: true });
      T('6', -.55, -.5, .7 * back(E(t, .4, .9)), 'gold', { r: Math.sin(now * 4) * -.5, w: .7 });
      const y = ay - .34, e = back(E(t, 1.2, 1.7));
      for (const d of [-1, -.34, .34, 1]) { g.beginPath(); g.moveTo(cx + (d * .42 - .07) * s, cy + (y - .16 * e) * s); g.lineTo(cx + (d * .42 + .07) * s, cy + (y - .16 * e) * s); g.lineTo(cx + d * .46 * s, cy + (y - .42 * e) * s); g.closePath(); shape('#f0b400'); }
      box(0, y, 1.1 * e, .34 * e, '#ffc91a'); box(0, y - .14 * e, 1.24 * e, .07 * e, '#ffe36a');
      if (t > 2.2) { const q = back(E(t, 2.2, 2.6)); callout(-.05, -.02, 1.5 * q, .44 * q, .1, y - .44); T('LOOSE THE FOUR ANGELS', -.05, -.03, .14 * q, 'plain', { w: 1.34 }); }
    }],
    // 12  which are bound in the great river Euphrates
    [5.5, t => {
      grad(['#8fd0ff', '#eaf6ff', '#6ab04a']);
      I('river', 0, ay - .5, tall ? .9 : 1.1);
      T('EUPHRATES', 0, -ay + .26, .26, 'blue', { wave: .09 });
      const free = E(t, 2.4, 3.6);
      for (let i = 0; i < 4; i++) {
        const x0 = (i - 1.5) * .44, a = -Math.PI / 2 + (i - 1.5) * .7;
        I('angel', x0 + Math.cos(a) * free * 3 + (free ? 0 : Math.sin(now * 30 + i) * .008), -.05 + Math.sin(a) * free * 3, .42, { r: free * (i % 2 ? 9 : -9), fx: i > 1 });
      }
      g.strokeStyle = '#7a4a12'; g.lineWidth = s * .022; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        for (let j = 0; j <= 40; j++) { const u = j / 40, x = (u - .5) * 2.1, y = -.13 + k * .1 + Math.sin(u * 30 + k) * .02 + free * free * (2.6 + k * .4) * (.6 + rnd(j, k) * .8); g.lineTo(cx + x * s, cy + y * s); }
        g.stroke();
      }
      if (t > 2.4 && t < 2.9) burst(0, -.05, .7, '#fff', 18, t * 4);
    }],
    // 13  prepared for an hour, and a day, and a month, and a year, for to slay the third part of men
    [5.5, t => {
      grad(['#003a2a', '#1aa86a', '#002a1a'], 1);
      const y = -ay + (tall ? .62 : .5), dx = tall ? .44 : .62, pop = i => back(E(t, i * .4, i * .4 + .3));
      I('hourglass', -1.5 * dx, y, .44 * pop(0), { r: now * 3 });
      I('clock', -.5 * dx, y, .44 * pop(1));
      if (pop(2) > 0) sheet(.5 * dx, y, .44 * pop(2), 'MONTH', '1');
      if (pop(3) > 0) sheet(1.5 * dx, y, .44 * pop(3), 'YEAR', '1', .1);
      ['HOUR', 'DAY', 'MONTH', 'YEAR'].forEach((w, i) => T(w, (i - 1.5) * dx, y + .34, .1, 'white', { a: pop(i), w: dx * .9 }));
      const e = back(E(t, 2, 2.6));
      I('crowd', 0, ay - .2, .3, { a: E(t, 2, 2.3) });
      if (e > 0) { pie(0, tall ? .3 : .36, (tall ? .5 : .42) * e, E(t, 3, 3.6) * .22); T('THE THIRD PART OF MEN', 0, ay - .5, .15, 'rainbow', { a: E(t, 3.2, 3.4) }); }
    }],
    // 14  and the number of the army of the horsemen were two hundred thousand thousand
    [6.5, t => {
      grad(['#c8d8ff', '#ffffff', '#b8a070']);
      const cols = tall ? 5 : 9, w = ax * 2 / cols, rows = Math.ceil(ay * 2 / (w * .8)) + 1, total = cols * rows, shown = Math.floor(E(t, .3, 4.2) ** 2 * total);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if ((i * 7) % total >= shown) continue;
        I('knight', -ax + (c + .5) * w + (r % 2) * w * .3, -ay + (r + .5) * w * .8 + bob(i, .025, 11), w * .78);
      }
      const n = Math.floor(E(t, .3, 4.4) ** 3 * 2e8), str = String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
      box(0, 0, ax * 2, .5, 'rgba(0,0,60,.72)', null);
      T(str, 0, -.03, .34, 'gold', { w: ax * 1.8 });
      T('AND I HEARD THE NUMBER OF THEM', 0, .36, .11, 'comic', { a: E(t, 4.4, 4.6), r: -.03 });
    }],
    // 15  the heads of the horses were as the heads of lions; and out of their mouths issued fire and smoke and brimstone
    [7, t => {
      grad(['#1a0a00', '#7a2a00', '#000']);
      const x = tall ? -.3 : -.5, y = .08, h = tall ? 1.2 : 1.1;
      I('snake', x - h * .62, y - h * .05, h * .6, { r: Math.sin(now * 7) * .25 - .5 });
      I('horse', x, y, h);
      I('lion', x + h * .4, y - h * .36, h * .44 * back(E(t, .3, .8)), { r: Math.sin(now * 5) * .06 });
      const sw = [['#e21b1b', 'FIRE'], ['#3b2ac8', 'JACINTH'], ['#ffe21a', 'BRIMSTONE']];
      sw.forEach(([c, w], i) => {
        const e = back(E(t, 1 + i * .5, 1.4 + i * .5));
        if (!e) return;
        const sx = mix(-ax - .4, x + h * (.06 + i * .11), e), sy = mix(-ay, y - h * .02 + i * h * .06, e);
        box(sx, sy, h * .2, h * .2, c);
        T(w, x + h * .12, y + h * .62, h * .15, i === 1 ? 'blue' : i ? 'gold' : 'fire', { a: t > 1.4 + i * .5 && t < 1.9 + i * .5 || (i === 2 && t > 2.4 && t < 3) ? 1 : 0, w: 1.2 });
      });
      if (t > 3) for (let i = 0; i < 26; i++) {
        const q = ((t - 3) * (1.1 + rnd(i, 1) * .7) + rnd(i, 2)) % 1, fx = x + h * .56 + q * (ax + .6), fy = y - h * .3 + (rnd(i, 3) - .5) * q * 1.2;
        if (i % 3 === 0) I('flame', fx, fy, .16 + q * .5, { r: Math.PI / 2 });
        else if (i % 3 === 1) oval(fx, fy - q * .2, .06 + q * .2, .05 + q * .16, '#8a8a8a', '#000');
        else oval(fx, fy + q * q * .7, .035, .035, '#ffe21a', '#000');
      }
      T('TAILS LIKE UNTO SERPENTS', 0, -ay + .22, .15, 'rainbow', { a: E(t, 4.6, 4.8), wave: .08 });
      if (t > 4.6) arrow(x - h * .3, -ay + .4, x - h * .55, y - h * .36, .07, '#fff');
    }],
    // 16  by these three was the third part of men killed
    [5, t => {
      grad(['#ffffff', '#e8e8e8']);
      const pull = .12 + E(t, 2.6, 3.4) ** 2 * 6;
      const [tx, ty] = pie(0, -.12, .5, pull, 0);
      ['FIRE', 'SMOKE', 'BRIMSTONE'].forEach((w, i) => {
        const e = E(t, .3 + i * .5, .6 + i * .5);
        if (!e || t > 2.6) return;
        const a = -.9 + i * .75, x0 = tx + Math.cos(a) * 1.25, y0 = ty + Math.sin(a) * .95;
        arrow(x0, y0, mix(x0, tx + Math.cos(a) * .3, e), mix(y0, ty + Math.sin(a) * .3, e), .1, ['#e21b1b', '#8a8a8a', '#ffe21a'][i]);
        T(w, Math.min(ax - .42, x0 + .1), y0 - .16, .12, 'plain', { w: .8 });
      });
      const n = tall ? 9 : 15;
      for (let i = 0; i < n; i++) {
        const dead = i % 3 === 0, e = dead ? E(t, 2.8 + i * .05, 3.2 + i * .05) : 0;
        I(['man1', 'man2', 'man3'][i % 3], (i - (n - 1) / 2) * (ax * 1.8 / n), ay - .3 + e * .16, .42, { r: e * Math.PI / 2 });
        if (e >= 1) cross((i - (n - 1) / 2) * (ax * 1.8 / n), ay - .34, .16);
      }
    }],
    // 17  and the rest of the men repented not
    [8.5, t => {
      grad(['#00a0a0', '#007070']);
      const S = [['gold', 'IDOLS OF GOLD'], ['idol', 'AND STONE'], ['knife', 'MURDERS'], ['witch', 'SORCERIES'], ['heart', 'FORNICATION'], ['thief', 'THEFTS']];
      const cols = tall ? 2 : 3, rows = 6 / cols, cw = ax * 1.8 / cols, ch = (ay * 2 - .9) / rows;
      S.forEach(([n, w], i) => {
        const e = back(E(t, .4 + i * .75, .75 + i * .75));
        if (!e) return;
        const x = (i % cols - (cols - 1) / 2) * cw, y = -ay + .15 + (Math.floor(i / cols) + .45) * ch, k = Math.min(cw, ch);
        I(n, x, y - k * .08, k * .62 * e, { r: (1 - e) * 4 + Math.sin(now * 3 + i) * .05 });
        T(w, x, y + k * .36, k * .13, 'white', { w: cw * .92 });
      });
      I('man3', ax - .5, ay - .5 + bob(0, .03, 4), .7, { a: E(t, 0, .2) });
      if (t > 5.2) { const q = t - 5.2, bx = ax - .9, by = ay - .3, x = Math.abs(((q * .9 + .5) % 2) - 1) * 2 * bx - bx, y = Math.abs(((q * .7 + .3) % 2) - 1) * 2 * by - by; T('REPENTED NOT', x, y, .3, 'rainbow', { w: 1.7, wave: .05 }); }
    }],
  ];

  // ---- one part after another, with whatever slide transition comes up ----
  let k = Math.max(0, Math.min(parts.length - 1, (parseInt(ctx.params.get('at'), 10) || 1) - 1)), st = 0, tr = 9, kind = 0, done = false, dark = 0, left = false;
  function wipe(e) {   // the previous part is still on top wherever the transition has not reached
    g.save(); g.beginPath();
    if (kind === 0) for (let i = 0; i < 8; i++) g.rect(0, H / 8 * (i + e), W, H / 8 * (1 - e));
    else if (kind === 1) { const nx = tall ? 6 : 10, ny = tall ? 10 : 6, cw = W / nx, chh = H / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = cl(e * 2 - ((i + j) % 2)); g.rect(i * cw + cw * q, j * chh, cw * (1 - q) + 1, chh + 1); } }
    else if (kind === 2) g.rect(W / 2 * e, H / 2 * e, W * (1 - e), H * (1 - e));
    else if (kind === 3) g.rect(W * e, 0, W * (1 - e), H);
    else { const n = 22, cw = W / n, m = Math.ceil(H / cw); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (rnd(i + j * 31, k) > e) g.rect(i * cw, j * cw, cw + 1, cw + 1); }
    g.clip(); g.drawImage(old, 0, 0); g.restore();
  }
  function go(n) {
    og.drawImage(cv, 0, 0);
    k = n; st = 0; tr = 0; kind = (kind + 1 + Math.floor(Math.random() * 3)) % 5;
  }
  addEventListener('pointerdown', () => { if (!done && st > .35) st = parts[k][0]; }, { signal: ac.signal, passive: true });

  const stop = loop((t, dt) => {
    fit();
    now = t;
    if (done) {
      dark += dt;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      if (dark > 2 && !left) { left = true; ctx.leave(); }
      if (dark > 6) { done = false; left = false; k = 0; st = 0; tr = 9; }
      return;
    }
    st += dt * (ctx.reduce ? .9 : 1.22); tr += dt;
    if (st >= parts[k][0]) { if (k === parts.length - 1) { done = true; dark = 0; return; } go(k + 1); }
    g.globalAlpha = 1;
    parts[k][1](st);
    if (tr < .45) wipe(tr / .45);
  });

  return {
    canvas: cv,
    busy: () => !done,
    dispose() { stop(); ac.abort(); cv.remove(); },
  };
}

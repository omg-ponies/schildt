// Kollage. A face cut out of a newspaper and glued into a scrapbook. Its eyes have been cut
// out with scissors and there are other eyes underneath, which watch the visitor. Make them
// go round ten times and they start cutting. Dev: ?laser (skip the wait), ?turns=N.
import { pointer, loop } from '../kit.js';
import { leaveSite, slowPage } from '../exit.js';

const PHOTO = new URL('./kollage.jpg', import.meta.url).href;
const EYES = [[.368, .372], [.602, .366]];              // eye centres, as fractions of the photograph
const TURNS = 10;

const R = Math.random, TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

function grain(w, h, lo, hi) {
  const c = make(w, h), x = c.getContext('2d'), im = x.createImageData(c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = lo + R() * (hi - lo); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  x.putImageData(im, 0, 0);
  return c;
}
function nonsense(n) {
  const L = 'enatrsildomgkvhfupäbcåöyj'; let s = '';
  while (s.length < n) { let w = 2 + Math.floor(R() * R() * 11); while (w--) s += L[Math.floor(R() * R() * L.length)]; s += ' '; }
  return s;
}

// The photograph as a newspaper would have printed it: one ink, a coarse screen at 45 degrees.
function halftone(x2, x0, y0, w, h, img, pitch) {
  const t = make(w, h), tc = t.getContext('2d');
  tc.drawImage(img, 0, 0, w, h);
  const src = tc.getImageData(0, 0, w, h).data, out = x2.getImageData(x0, y0, w, h), d = out.data;
  const s = Math.SQRT1_2 / pitch, aa = 1.1 / pitch;
  const lum = (x, y) => {
    x = clamp(Math.round(x), 0, w - 1); y = clamp(Math.round(y), 0, h - 1);
    const i = (y * w + x) * 4;
    return clamp(((src[i] * .3 + src[i + 1] * .59 + src[i + 2] * .11) / 255 - .5) * 1.3 + .5, 0, 1);
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + y) * s, v = (x - y) * s, cu = Math.floor(u) + .5, cv = Math.floor(v) + .5;
    const l = lum((cu + cv) / (2 * s), (cu - cv) / (2 * s));
    const r = Math.sqrt(1 - l) * .74;
    const ink = clamp((r - Math.hypot(u - cu, v - cv)) / aa + .5, 0, 1) * .9, soft = 1 - .1 * (1 - lum(x, y));
    const i = (y * w + x) * 4;
    d[i] = d[i] * soft * (1 - ink) + 34 * ink; d[i + 1] = d[i + 1] * soft * (1 - ink) + 31 * ink; d[i + 2] = d[i + 2] * soft * (1 - ink) + 30 * ink;
  }
  x2.putImageData(out, x0, y0);
}

export async function mount(host, ctx) {
  const img = new Image();
  if (!await new Promise(ok => { img.onload = () => ok(true); img.onerror = () => ok(false); img.src = PHOTO; })) return null;

  const canvas = document.createElement('canvas');
  host.append(canvas);
  const c = canvas.getContext('2d');
  const ac = new AbortController();
  const ptr = pointer(ac.signal);
  const q = ctx.params;

  let W, H, u, live, lx, shadow, sx, gcv, gx, GW, GH, cellW, cellH, cells0;
  let eyes, anchor, mid, rot, pupilR;
  let phase, turnAcc, turns, lastAng, charge, laserT, target, lastBurn, dirty, settleIn, auto, gaze;
  let pieces, sparks, smoke, page, left;

  function build() {
    u = Math.min(devicePixelRatio || 1, 2);
    W = canvas.width = Math.round(innerWidth * u); H = canvas.height = Math.round(innerHeight * u);
    const ar = img.width / img.height;
    let ph = H * .76, pw = ph * ar;
    if (pw > W * .7) { pw = W * .7; ph = pw / ar; }
    pw = Math.round(pw); ph = Math.round(ph);
    const col = Math.round(pw * .2), cap = Math.round(ph * .09), cw = pw + col, ch = ph + cap;

    // ---- the clipping ----
    const clip = make(cw, ch), k = clip.getContext('2d');
    k.fillStyle = '#d9d0b6'; k.fillRect(0, 0, cw, ch);
    k.globalCompositeOperation = 'multiply';
    k.globalAlpha = .5; k.drawImage(grain(cw / 2, ch / 2, 215, 255), 0, 0, cw, ch);
    k.globalAlpha = .35; k.drawImage(grain(cw / 14, ch / 3, 225, 255), 0, 0, cw, ch);      // fibres
    k.globalAlpha = 1;
    const age = k.createRadialGradient(cw * .5, ch * .45, ph * .2, cw * .5, ch * .5, ph * .8);
    age.addColorStop(0, '#fff'); age.addColorStop(1, '#e2cfa0');
    k.fillStyle = age; k.fillRect(0, 0, cw, ch);
    k.globalCompositeOperation = 'source-over';
    // the other side of the page, showing through
    k.fillStyle = 'rgba(40,36,30,.055)';
    const lh0 = ph * .021;
    for (let y = lh0; y < ch; y += lh0) for (let x = col * 1.1; x < cw;) { const w = lh0 * (1 + R() * 5); if (R() < .93) k.fillRect(x, y, w, lh0 * .5); x += w + lh0 * .5; if (R() < .03) x += lh0 * 4; }
    halftone(k, col, 0, pw, ph, img, Math.max(2.6, pw / 118));
    // the column beside it and the caption under it, in no language
    const fs = Math.max(5.5 * u, ph * .0165);
    k.fillStyle = 'rgba(30,27,25,.88)'; k.textBaseline = 'top';
    k.save(); k.beginPath(); k.rect(fs * .4, 0, col - fs * 1.3, ch); k.clip();
    k.font = `${fs}px Georgia, 'Times New Roman', serif`;
    for (let y = fs * .3, n = 0; y < ch; y += fs * 1.18, n++) k.fillText(nonsense(40), fs * .4 + (R() < .12 ? fs : 0), y);
    k.restore();
    k.fillRect(col - fs * .45, 0, Math.max(1, u * .6), ch);
    k.save(); k.beginPath(); k.rect(col, ph, pw, cap); k.clip();
    k.font = `italic ${fs * 1.05}px Georgia, 'Times New Roman', serif`;
    for (let y = ph + fs * .6; y < ch; y += fs * 1.3) k.fillText(nonsense(120), col + fs * .3, y);
    k.restore();
    // scissors, in a hurry
    const P = (fx, fy) => [col + fx * pw, fy * ph];
    const cut = [[-.19, 1.075], [-.2, .6], [-.03, .565], [.085, .47], [.12, .27], [.17, .1], [.3, .004], [.75, 0], [.91, .1], [.955, .3], [.91, .46], [1, .545], [.995, 1.03], [.6, 1.088], [.22, 1.06]].map(p => P(p[0], p[1]));
    k.globalCompositeOperation = 'destination-in';
    k.beginPath(); cut.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); k.fill();
    k.globalCompositeOperation = 'source-over';

    // ---- the page it is glued to ----
    live = make(W, H); lx = live.getContext('2d');
    lx.fillStyle = '#4d5960'; lx.fillRect(0, 0, W, H);
    lx.globalCompositeOperation = 'multiply';
    lx.globalAlpha = .55; lx.drawImage(grain(W / 2, H / 2, 200, 255), 0, 0, W, H);
    lx.globalAlpha = .5; lx.drawImage(grain(W / 3, H / 26, 205, 255), 0, 0, W, H);
    lx.globalAlpha = 1; lx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 900; i++) {      // flecks in the sugar paper
      lx.strokeStyle = R() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.09)'; lx.lineWidth = u * (.5 + R());
      const x = R() * W, y = R() * H, a = R() * TAU, l = u * (2 + R() * 9);
      lx.beginPath(); lx.moveTo(x, y); lx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); lx.stroke();
    }
    rot = (R() < .5 ? -1 : 1) * (.03 + R() * .04);
    const X0 = W * .5 + (R() - .5) * W * .04, Y0 = H * .5 + (R() - .5) * H * .02;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const toScreen = (x, y) => { x -= cw / 2; y -= ch / 2; return [X0 + cs * x - sn * y, Y0 + sn * x + cs * y]; };
    lx.save();
    lx.translate(X0, Y0); lx.rotate(rot);
    lx.shadowColor = 'rgba(0,0,0,.5)'; lx.shadowBlur = 14 * u; lx.shadowOffsetX = 3 * u; lx.shadowOffsetY = 5 * u;
    lx.drawImage(clip, -cw / 2, -ch / 2);
    lx.restore();
    // tape
    for (const [fx, fy, a] of [[.2, .02, -.5], [.99, .8, 1.3]]) {
      const p = toScreen(col + fx * pw, fy * ph);
      lx.save(); lx.translate(p[0], p[1]); lx.rotate(rot + a + (R() - .5) * .2);
      lx.shadowColor = 'rgba(0,0,0,.25)'; lx.shadowBlur = 3 * u; lx.shadowOffsetY = u;
      lx.fillStyle = 'rgba(226,214,170,.62)'; lx.fillRect(-pw * .1, -pw * .028, pw * .2, pw * .056);
      lx.shadowColor = 'transparent'; lx.fillStyle = 'rgba(255,255,255,.12)'; lx.fillRect(-pw * .1, -pw * .028, pw * .2, pw * .012);
      lx.restore();
    }
    // the eyes, cut right through
    const rx = pw * .083, ry = pw * .062;
    pupilR = ry * .5;
    eyes = EYES.map(([fx, fy]) => {
      const [x, y] = toScreen(col + fx * pw, fy * ph), hole = new Path2D(), inv = new Path2D();
      const n = 9, a0 = R() * TAU;
      for (let i = 0; i < n; i++) {
        const a = a0 + i / n * TAU + (R() - .5) * .3, k2 = .86 + R() * .26;
        const px = Math.cos(a) * rx * k2, py = Math.sin(a) * ry * k2;
        const X = x + cs * px - sn * py, Y = y + sn * px + cs * py;
        if (i) { hole.lineTo(X, Y); inv.lineTo(X, Y); } else { hole.moveTo(X, Y); inv.moveTo(X, Y); }
      }
      hole.closePath(); inv.closePath(); inv.rect(x - rx * 4, y - rx * 4, rx * 8, rx * 8);
      lx.globalCompositeOperation = 'destination-out'; lx.fill(hole); lx.globalCompositeOperation = 'source-over';
      return { x, y, rx, ry, hole, inv, px: x, py: y, seed: R() * 100 };
    });
    mid = [(eyes[0].x + eyes[1].x) / 2, (eyes[0].y + eyes[1].y) / 2 + ry * .4];
    // the paper right under one eye can never be cut, so there is always a piece that counts as the face
    anchor = [eyes[0].x - sn * ry * 1.5, eyes[0].y + cs * ry * 1.5];

    // a coarse copy of what is left of the page, for finding the pieces that have come loose
    const g = Math.max(3, Math.round(3.5 * u));
    GW = Math.ceil(W / g); GH = Math.ceil(H / g); cellW = W / GW; cellH = H / GH;
    gcv = make(GW, GH); gx = gcv.getContext('2d', { willReadFrequently: true });
    shadow = make(W / 8, H / 8); sx = shadow.getContext('2d');
    cells0 = GW * GH;

    phase = q.has('laser') ? 'charge' : 'watch';
    turnAcc = 0; turns = q.has('turns') ? +q.get('turns') : 0; lastAng = null; charge = 0; laserT = 0;
    target = [W / 2, H * .3]; lastBurn = null; dirty = true; settleIn = 0; auto = null;
    gaze = { x: W * .5, y: H * .4, t: 0 };
    pieces = []; sparks = []; smoke = []; page = null; left = false;
  }

  // ---- cutting ----
  function burn(x0, y0, x1, y1) {
    const g = cellW;
    lx.save();
    lx.beginPath(); lx.rect(0, 0, W, H);
    for (const e of eyes) lx.ellipse(e.x, e.y, e.rx * 1.75, e.ry * 1.9, rot, 0, TAU);
    lx.clip('evenodd');
    lx.lineCap = lx.lineJoin = 'round';
    const line = () => { lx.beginPath(); lx.moveTo(x0, y0); lx.lineTo(x1 + .01, y1 + .01); lx.stroke(); };
    lx.globalCompositeOperation = 'source-atop';
    lx.strokeStyle = 'rgba(70,32,8,.3)'; lx.lineWidth = g * 5.5; line();
    lx.strokeStyle = 'rgba(16,8,3,.8)'; lx.lineWidth = g * 3.3; line();
    lx.globalCompositeOperation = 'destination-out';
    lx.strokeStyle = '#000'; lx.lineWidth = g * 2.3; line();
    lx.restore();
    dirty = true;
  }

  function spawn(list, kick) {
    let x0 = GW, y0 = GH, x1 = 0, y1 = 0, mx = 0, my = 0;
    for (const i of list) { const x = i % GW, y = (i / GW) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; mx += x; my += y; }
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(GW - 1, x1 + 1); y1 = Math.min(GH - 1, y1 + 1);
    const ox = Math.floor(x0 * cellW), oy = Math.floor(y0 * cellH);
    const w = Math.ceil((x1 + 1) * cellW) - ox, h = Math.ceil((y1 + 1) * cellH) - oy;
    const mask = make(w, h), m = mask.getContext('2d'), ex = cellW * .9, ey = cellH * .9;
    for (const i of list) { const x = i % GW, y = (i / GW) | 0; m.fillRect(x * cellW - ox - ex, y * cellH - oy - ey, cellW + 2 * ex, cellH + 2 * ey); }
    lx.globalCompositeOperation = 'destination-out'; lx.drawImage(mask, ox, oy); lx.globalCompositeOperation = 'source-over';
    if (list.length < 14 || pieces.length > 60) return;
    const sp = make(w, h), s = sp.getContext('2d');
    s.drawImage(kick.from, -ox, -oy);
    s.globalCompositeOperation = 'destination-in'; s.drawImage(mask, 0, 0);
    const cx = (mx / list.length + .5) * cellW, cy = (my / list.length + .5) * cellH;
    pieces.push({ cv: sp, x: cx, y: cy, ox: cx - ox, oy: cy - oy, a: 0, vx: (cx - W / 2) / W * 260 * u + (R() - .5) * 120 * u, vy: (-40 - R() * 120) * u, va: (R() - .5) * 2.4 });
  }

  // find what is no longer joined to the face, and let it go
  function settle() {
    gx.clearRect(0, 0, GW, GH); gx.drawImage(live, 0, 0, GW, GH);
    const a = gx.getImageData(0, 0, GW, GH).data, n = GW * GH, lab = new Int32Array(n), stack = [];
    const solid = i => a[i * 4 + 3] > 128;
    const flood = (s, id) => {
      const out = [s]; lab[s] = id; stack.push(s);
      while (stack.length) {
        const i = stack.pop(), x = i % GW;
        for (const j of [x > 0 ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (j >= 0 && j < n && !lab[j] && solid(j)) { lab[j] = id; stack.push(j); out.push(j); }
      }
      return out;
    };
    const s = clamp(Math.floor(anchor[1] / cellH), 0, GH - 1) * GW + clamp(Math.floor(anchor[0] / cellW), 0, GW - 1);
    const kept = solid(s) ? flood(s, 1).length : 0;
    const snap = make(W, H); let snapped = false;
    for (let i = 0, id = 1; i < n; i++) if (!lab[i] && solid(i)) {
      if (!snapped) { snap.getContext('2d').drawImage(live, 0, 0); snapped = true; }
      spawn(flood(i, ++id), { from: snap });
    }
    sx.clearRect(0, 0, shadow.width, shadow.height);
    sx.shadowColor = 'rgba(0,0,0,.42)'; sx.shadowBlur = 2.2 * u; sx.shadowOffsetX = shadow.width + .6 * u; sx.shadowOffsetY = .9 * u;
    sx.drawImage(live, -shadow.width, 0, shadow.width, shadow.height);
    dirty = false;
    return kept / cells0;
  }

  function drawEyes(k) {
    const st = Math.min(turns, TURNS) / TURNS, hot = phase === 'watch' ? 0 : Math.min(1, charge);
    for (const e of eyes) {
      k.save();
      k.beginPath(); k.ellipse(e.x, e.y, e.rx * 1.4, e.ry * 1.5, rot, 0, TAU); k.clip();
      k.fillStyle = '#f5f1e6'; k.fillRect(e.x - e.rx * 2, e.y - e.rx * 2, e.rx * 4, e.rx * 4);
      // the more they have been made to go round, the worse they look
      k.strokeStyle = 'rgba(196,34,30,.75)'; k.lineWidth = u * 1.1; k.lineCap = 'round';
      for (let i = 0, n = Math.round(st * 16 + hot * 6); i < n; i++) {
        const a = e.seed + i * 2.399, r0 = 1.25, r1 = .95 - .6 * st * (.4 + .6 * Math.abs(Math.sin(i * 12.9898 + e.seed)));
        k.beginPath(); k.moveTo(e.x + Math.cos(a) * e.rx * r0, e.y + Math.sin(a) * e.ry * r0);
        const b = a + Math.sin(i * 7.1) * .35, r2 = (r0 + r1) / 2;
        k.lineTo(e.x + Math.cos(b) * e.rx * r2, e.y + Math.sin(b) * e.ry * r2);
        k.lineTo(e.x + Math.cos(a - Math.sin(i * 3.3) * .25) * e.rx * r1, e.y + Math.sin(a) * e.ry * r1); k.stroke();
      }
      const pr = pupilR * (1 - .28 * st);
      if (hot > 0) {
        const gl = k.createRadialGradient(e.px, e.py, pr * .4, e.px, e.py, pr * 3);
        gl.addColorStop(0, `rgba(255,60,30,${.75 * hot})`); gl.addColorStop(1, 'rgba(255,40,20,0)');
        k.fillStyle = gl; k.fillRect(e.x - e.rx * 2, e.y - e.rx * 2, e.rx * 4, e.rx * 4);
      }
      k.fillStyle = hot > 0 ? `rgb(${Math.round(20 + 225 * hot)},${Math.round(18 + 30 * hot)},${Math.round(16 + 10 * hot)})` : '#141210';
      k.beginPath(); k.ellipse(e.px, e.py, pr * .92, pr * 1.12, rot, 0, TAU); k.fill();
      // the paper above casts a little shadow into the hole
      k.shadowColor = 'rgba(0,0,0,.6)'; k.shadowBlur = 5 * u; k.shadowOffsetX = 2.5 * u; k.shadowOffsetY = 3.5 * u;
      k.fillStyle = '#000'; k.fill(e.inv, 'evenodd');
      k.restore();
    }
  }

  function finish() {
    if (!leaveSite(q)) build();
  }

  build();
  addEventListener('resize', build, { signal: ac.signal });

  const stop = loop((t, dt) => {
    ptr.tick(dt);
    const px = ptr.x * W, py = (1 - ptr.y) * H, live_ = ptr.seen && ptr.idle < (phase === 'laser' ? 2.5 : 6);

    // where the eyes are looking
    if (phase === 'laser' && !live_) {
      // nobody is steering: they carry on by themselves, edge to edge
      if (!auto || auto.k >= 1) {
        const edge = () => { const s = Math.floor(R() * 4), m = 40 * u; return s === 0 ? [-m, R() * H] : s === 1 ? [W + m, R() * H] : s === 2 ? [R() * W, -m] : [R() * W, H + m]; };
        const from = auto ? auto.to : edge(); let to = edge();
        for (let i = 0; i < 8 && Math.hypot(to[0] - from[0], to[1] - from[1]) < Math.min(W, H) * .8; i++) to = edge();
        auto = { from, to, k: 0, len: Math.hypot(to[0] - from[0], to[1] - from[1]) };
      }
      auto.k += 1000 * u * dt / auto.len;
      target = [auto.from[0] + (auto.to[0] - auto.from[0]) * auto.k, auto.from[1] + (auto.to[1] - auto.from[1]) * auto.k];
    } else if (live_) { target = [px, py]; auto = null; }
    else {
      if ((gaze.t -= dt) < 0) { gaze = { x: W * (.1 + R() * .8), y: H * (.1 + R() * .8), t: .6 + R() * R() * 5 }; }
      target = [target[0] + (gaze.x - target[0]) * Math.min(1, dt * 9), target[1] + (gaze.y - target[1]) * Math.min(1, dt * 9)];
    }
    const dizzy = phase === 'watch' ? Math.max(0, turns - 6) / 4 : 1;
    for (const e of eyes) {
      const dx = target[0] - e.x, dy = target[1] - e.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (e.rx * 3.5));
      const tx = e.x + dx / d * (e.rx - pupilR * .8) * k + (R() - .5) * dizzy * u * 1.6, ty = e.y + dy / d * (e.ry - pupilR * .75) * k + (R() - .5) * dizzy * u * 1.6;
      const f = Math.min(1, dt * 26);
      e.px += (tx - e.px) * f; e.py += (ty - e.py) * f;
    }

    if (phase === 'watch') {
      // count how many times they have been led all the way round
      const dx = px - mid[0], dy = py - mid[1];
      if (live_ && Math.hypot(dx, dy) > eyes[0].rx * 1.2) {
        const a = Math.atan2(dy, dx);
        if (lastAng !== null) { let d = a - lastAng; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; turnAcc += d; }
        lastAng = a;
        if (Math.abs(turnAcc) >= TAU) { turnAcc -= Math.sign(turnAcc) * TAU; turns++; }
      } else lastAng = null;
      if (turns >= TURNS) { phase = 'charge'; charge = 0; }
    } else if (phase === 'charge') {
      if ((charge += dt / .9) >= 1) { phase = 'laser'; lastBurn = null; laserT = 0; page = slowPage(W, H, u); }   // what is under the paper has begun to load
    } else if (phase === 'laser') {
      laserT += dt;
      const x = target[0], y = target[1];
      if (lastBurn) burn(lastBurn[0], lastBurn[1], x, y);
      lastBurn = [x, y];
      for (let i = 0; i < 2; i++) sparks.push({ x, y, vx: (R() - .5) * 420 * u, vy: (R() - .75) * 420 * u, l: .2 + R() * .3 });
      if (R() < dt * 22) smoke.push({ x, y, vx: (R() - .5) * 26 * u, vy: -(30 + R() * 50) * u, l: 1, r: (4 + R() * 7) * u });
      if (dirty && (settleIn -= dt) < 0) {
        settleIn = .11;
        const left = settle();
        if (left < .46 || laserT > 26) {
          // the glue gives up: what is left of the page goes, face and all
          const sp = make(W, H), s = sp.getContext('2d');
          drawEyes(s); s.drawImage(live, 0, 0);
          lx.clearRect(0, 0, W, H); sx.clearRect(0, 0, shadow.width, shadow.height);
          pieces.push({ cv: sp, x: mid[0], y: mid[1], ox: mid[0], oy: mid[1], a: 0, vx: (R() - .5) * 60 * u, vy: -30 * u, va: (R() < .5 ? -1 : 1) * (.25 + R() * .5) });
          phase = 'fall';
        }
      }
    } else if (phase === 'fall' && !pieces.length) phase = 'gone';
    if (page) {
      page.tick(phase === 'gone' ? dt : dt * .5, phase === 'gone' ? 1 : .45);     // it only gets the line to itself once the paper is gone
      if (page.done && !left) { left = true; finish(); }
    }

    // ---- draw ----
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    if (page) c.drawImage(page.canvas, 0, 0); else { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); }
    if (phase !== 'fall' && phase !== 'gone') {
      c.drawImage(shadow, 0, 0, W, H);
      drawEyes(c);
      c.drawImage(live, 0, 0);
    }
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.vy += 2500 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.y - Math.max(p.cv.width, p.cv.height) > H) { pieces.splice(i, 1); continue; }
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.drawImage(p.cv, -p.ox, -p.oy); c.restore();
    }
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      if ((s.l -= dt / 1.3) <= 0) { smoke.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.r += 9 * u * dt;
      const sg = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 1.8);
      sg.addColorStop(0, `rgba(60,56,52,${.13 * s.l})`); sg.addColorStop(1, 'rgba(60,56,52,0)');
      c.fillStyle = sg; c.fillRect(s.x - s.r * 1.8, s.y - s.r * 1.8, s.r * 3.6, s.r * 3.6);
    }
    if (phase === 'laser') {
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      const fl = .94 + .06 * Math.sin(t * 61);
      for (const [w, col] of [[13, 'rgba(255,20,10,.16)'], [5.5, 'rgba(255,40,24,.5)'], [1.8, 'rgba(255,210,190,.95)']]) {
        c.strokeStyle = col; c.lineWidth = w * u * fl;
        for (const e of eyes) { c.beginPath(); c.moveTo(e.px, e.py); c.lineTo(target[0], target[1]); c.stroke(); }
      }
      const gl = c.createRadialGradient(target[0], target[1], 0, target[0], target[1], 16 * u);
      gl.addColorStop(0, 'rgba(255,230,200,.9)'); gl.addColorStop(.3, 'rgba(255,90,40,.5)'); gl.addColorStop(1, 'rgba(255,40,20,0)');
      c.fillStyle = gl; c.fillRect(target[0] - 16 * u, target[1] - 16 * u, 32 * u, 32 * u);
    }
    c.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      if ((s.l -= dt) <= 0) { sparks.splice(i, 1); continue; }
      s.vy += 900 * u * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      c.fillStyle = `rgba(255,${150 + Math.round(80 * s.l)},60,${Math.min(1, s.l * 4)})`; c.fillRect(s.x, s.y, 1.6 * u, 1.6 * u);
    }
    c.globalCompositeOperation = 'source-over';
  });

  return {
    canvas,
    busy: () => phase !== 'watch',     // once it has started cutting, it gets to finish
    dispose() { stop(); ac.abort(); },
  };
}

// Where a visit ends. A world that finishes for good calls leaveSite(); it answers false when
// leaving is switched off (?solo, or inside the gallery's frames) and the world starts over.
export const DESTINATION = 'https://www.linkedin.com/in/johannesschildt';

export function leaveSite(params) {
  if (params.has('solo') || window.top !== window) return false;
  location.href = DESTINATION;
  return true;
}

// What is seen while the destination "loads": a page arriving over a very slow line. It is
// nobody's page in particular (no words, no marks of the destination), only the manner of
// arriving: grey, then white, then the bones of a layout, then pictures a strip at a time,
// coarse first. A world shows the canvas however it likes, calls tick(dt) and leaves when
// done is true. cap holds the load back (a world still busy with something else).
export function slowPage(W, H, u, { white = false } = {}) {
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cv = mk(), full = mk(), coarse = mk();
  const c = cv.getContext('2d'), f = full.getContext('2d'), R = Math.random;
  const w = W / u, h = H / u, SB = 22, m = Math.max(16, Math.min(40, w * .06)), cw = Math.min(w - 2 * m, 600);
  const rr = (x, a, b, ww, hh, r) => { x.beginPath(); x.roundRect(a, b, ww, hh, r); };
  const texts = [], imgs = [];       // texts: draw functions in document order; imgs: [x, y, w, h]

  // ---- the finished page, drawn once ----
  f.scale(u, u); f.fillStyle = '#fff'; f.fillRect(0, 0, w, h);
  let y = m;
  imgs.push([m, y, 34, 34]);
  rr(f, m, y, 34, 34, 5); f.fillStyle = '#0a66c2'; f.fill();
  const bar = (x, yy, ww, hh, col = '#c9ced3') => texts.push(g => { rr(g, x, yy, ww, hh, hh / 2); g.fillStyle = col; g.fill(); });
  bar(m + cw - 62, y + 12, 62, 10); bar(m + cw - 140, y + 12, 62, 10);
  y += 34 + 12;
  texts.push(g => { g.fillStyle = '#d7dbdf'; g.fillRect(0, y0, w, 1); }); const y0 = y;
  y += 22;
  bar(m, y, cw * .86, 20, '#8b949c'); y += 30; bar(m, y, cw * .58, 20, '#8b949c'); y += 40;
  for (let i = 0; i < 3; i++) {
    const yy = y;
    texts.push(g => { rr(g, m + .5, yy + .5, Math.min(cw, 380), 44, 22); g.lineWidth = 1.2; g.strokeStyle = i ? '#7d858c' : '#0a66c2'; g.stroke();
      rr(g, m + Math.min(cw, 380) * .3, yy + 17, Math.min(cw, 380) * .4, 10, 5); g.fillStyle = i ? '#aab1b7' : '#0a66c2'; g.fill(); });
    y += 56;
  }
  y += 10;
  const hh = Math.max(120, Math.min(cw * .6, h - SB - y - 70));
  imgs.push([m, y, cw, hh]);
  f.save(); rr(f, m, y, cw, hh, 0); f.clip();
  const sky = f.createLinearGradient(0, y, 0, y + hh); sky.addColorStop(0, '#dbe9f4'); sky.addColorStop(1, '#f3ece2');
  f.fillStyle = sky; f.fillRect(m, y, cw, hh);
  f.fillStyle = '#f6d58a'; f.beginPath(); f.arc(m + cw * .84, y + hh * .24, hh * .13, 0, 7); f.fill();
  [[.2, 1.0, '#56687a'], [.5, 1.18, '#0a66c2'], [.8, 1.0, '#c37d16']].forEach(([fx, k, col]) => {
    const r = hh * .15 * k, bx = m + cw * fx, by = y + hh;
    f.fillStyle = col; f.beginPath(); f.arc(bx, by - r * 3.3, r, 0, 7); f.fill();
    rr(f, bx - r * 1.9, by - r * 2.1, r * 3.8, r * 3, r * 1.3); f.fill();
  });
  f.restore();
  y += hh + 22;
  bar(m, y, cw * .7, 10); y += 20; bar(m, y, cw * .82, 10); y += 20; bar(m, y, cw * .44, 10); y += 34;
  for (let i = 0; i < 4 && m + i * 58 + 44 < m + cw; i++) {
    imgs.push([m + i * 58, y, 44, 44]);
    f.fillStyle = ['#56687a', '#c37d16', '#0a66c2', '#7a3e98'][i]; f.beginPath(); f.arc(m + i * 58 + 22, y + 22, 22, 0, 7); f.fill();
  }
  // the same page as a first rough pass would show it
  const B = 14, sw = Math.ceil(w / B), sh = Math.ceil(h / B), small = document.createElement('canvas');
  small.width = sw; small.height = sh; small.getContext('2d').drawImage(full, 0, 0, sw, sh);
  const k = coarse.getContext('2d'); k.imageSmoothingEnabled = false; k.drawImage(small, 0, 0, sw * B * u, sh * B * u);

  const area = imgs.map(r => r[2] * r[3]), total = area.reduce((a, b) => a + b, 0);
  let p = 0, stall = .4, burst = 0, rate = 0, held = 0;

  function draw() {
    c.setTransform(u, 0, 0, u, 0, 0);
    const wipe = white ? 1 : Math.min(1, p / .1);
    c.fillStyle = '#c0c0c0'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, Math.floor(wipe * (h - SB) / 16) * 16);
    const nt = Math.floor(Math.max(0, Math.min(1, (p - .1) / .24)) * (texts.length + imgs.length));
    for (let i = 0; i < Math.min(nt, texts.length); i++) texts[i](c);
    // pictures: an empty frame first, then rough rows, then fine rows
    let acc = 0;
    imgs.forEach((r, i) => {
      if (nt < Math.round((i + 1) * (texts.length + imgs.length) / (imgs.length + 1))) return;
      const [x, yy, ww, hi] = r, a0 = acc / total, a1 = (acc += area[i]) / total;
      const part = (lo, hi_) => Math.max(0, Math.min(1, ((p - lo) / (hi_ - lo) - a0) / (a1 - a0)));
      const rough = Math.min(hi, Math.floor(part(.34, .52) * hi / B) * B + (part(.34, .52) >= 1 ? B : 0));
      const fine = Math.min(hi, Math.floor(part(.52, 1) * hi / 5) * 5 + (part(.52, 1) >= 1 ? 5 : 0));
      c.strokeStyle = '#9a9a9a'; c.lineWidth = 1; c.strokeRect(x + .5, yy + .5, ww - 1, hi - 1);
      if (ww > 40 && hi > 40) {                     // the little picture-not-here-yet sign
        c.fillStyle = '#e6e6e6'; c.fillRect(x + 5, yy + 5, 14, 14); c.strokeRect(x + 5.5, yy + 5.5, 13, 13);
        c.fillStyle = '#d33'; c.fillRect(x + 8, yy + 8, 4, 4); c.fillStyle = '#3a3'; c.beginPath(); c.arc(x + 14.5, yy + 10.5, 2.2, 0, 7); c.fill();
        c.fillStyle = '#36c'; c.beginPath(); c.moveTo(x + 8, yy + 16); c.lineTo(x + 11.5, yy + 12); c.lineTo(x + 15, yy + 16); c.fill();
      }
      if (rough > 0) c.drawImage(coarse, x * u, yy * u, ww * u, rough * u, x, yy, ww, rough);
      if (fine > 0) c.drawImage(full, x * u, yy * u, ww * u, fine * u, x, yy, ww, fine);
    });
    // the strip along the bottom of an old browser, with its row of blocks
    const sy = h - SB;
    c.fillStyle = '#c0c0c0'; c.fillRect(0, sy, w, SB);
    c.fillStyle = '#fff'; c.fillRect(0, sy, w, 1); c.fillStyle = '#808080'; c.fillRect(0, sy + 1, w, 1);
    const well = (x, ww) => { c.fillStyle = '#808080'; c.fillRect(x, sy + 4, ww, 1); c.fillRect(x, sy + 4, 1, SB - 7);
      c.fillStyle = '#fff'; c.fillRect(x, sy + SB - 4, ww, 1); c.fillRect(x + ww - 1, sy + 4, 1, SB - 7); };
    const pw = Math.min(150, w * .34);
    well(4, w - pw - 12); well(w - pw - 4, pw);
    const n = Math.floor((pw - 6) / 9), on = Math.min(n, Math.floor(p * (n + .999)));
    c.fillStyle = '#000080';
    for (let i = 0; i < on; i++) c.fillRect(w - pw - 1 + i * 9, sy + 7, 7, SB - 13);
  }
  draw();

  return {
    canvas: cv,
    get done() { return held > .7; },
    tick(dt, cap = 1) {
      if (p >= 1) { held += dt; return; }
      if (stall > 0) { stall -= dt; return; }
      if ((burst -= dt) <= 0) { stall = .12 + R() * R() * 1.7; burst = .25 + R() * 1.1; rate = (.5 + R()) / 16; }
      const q = Math.min(cap, 1, p + dt * rate);
      if (q !== p) { p = q; draw(); }
    },
  };
}

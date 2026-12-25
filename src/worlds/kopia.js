// Kopia. A white page, and nothing else: no machine, no button. It is a copier's glass seen
// as the copier sees it, the way an old scanned receipt looks, black on white and nothing in
// between. Left alone it copies the empty glass, with one hair on it, over and over.
// A tap anywhere brings up the browser's own question about the camera. If the answer is
// yes one picture is taken (the white screen is the lamp), the camera is switched off, and
// the picture is laid on the glass like a slip of paper. Then the copy is copied, and the
// copy of that, each a little smaller, crooked and harder than the last, until the portrait
// is a pattern nobody sat for. Then the pieces of the pattern turn out to be worms, which
// eat one another for a while, and stop. The picture never leaves the device.
// Dev: ?src=<same-origin image> stands in for the camera, ?n=<copies>.
import { stage, loop } from '../kit.js';

const R = Math.random;
const HASH = `float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`;

// ---- one pass over the glass ----
const COPY = `
uniform sampler2D uSrc;
uniform vec2 uRes, uShift, uLev;
uniform vec3 uWob;
uniform vec4 uSlip;       // where the photograph lies: centre, size, tilt
uniform float uRot, uScale, uK, uEdge, uGen, uKind, uUneven, uA;   // kind 0: a copy of the last copy, 1: of the photograph, 2: of nothing
${HASH}
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
// paper on a white lid: all that shows of its edge is the shadow along two sides
float sheet(vec2 q){ return (q.x > 1. && q.x < 1.006 && q.y > -.004 && q.y < 1.) || (q.y < 0. && q.y > -.004 && q.x > 0. && q.x < 1.006) ? .12 : .97; }
float L(vec2 q){
  if (uKind > 1.5) {
    float hair = smoothstep(.0024, .0008, abs(q.y - .58 - .05*sin(q.x*11.) - .3*(q.x-.4)*(q.x-.4))) * step(.34, q.x) * step(q.x, .52);
    return .97 - .9*hair;
  }
  if (uKind > .5) {
    vec2 d = q - uSlip.xy; d.x *= uA;
    float cs = cos(uSlip.w), sn = sin(uSlip.w);
    d = mat2(cs, -sn, sn, cs) * d; d.x /= uA;
    vec2 p = d / uSlip.z + .5;
    if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return sheet(p);
    return pow(clamp((dot(texture(uSrc, p).rgb, vec3(.299, .587, .114)) - uLev.x) * uLev.y, 0., 1.), .85);
  }
  if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return sheet(q);
  return texture(uSrc, q).r;
}
void main(){
  vec2 c = uv - .5; c.x *= uA;
  float cs = cos(uRot), sn = sin(uRot);
  c = mat2(cs, -sn, sn, cs) * c * uScale; c.x /= uA;
  vec2 q = c + .5 + uShift;
  q.x += sin(q.y * uWob.y + uWob.z) * uWob.x;                               // the feed is never quite straight
  vec2 px = 1. / uRes;
  float s = L(q) * 2., w = 0., m = 0.;
  for (int i = 0; i < 4; i++) { float a = float(i)*1.5708 + .4; s += L(q + vec2(cos(a), sin(a)) * 1.2 * px); }
  s /= 6.;
  for (int i = 0; i < 8; i++) { float a = float(i)*.7854; w += L(q + vec2(cos(a), sin(a)) * 5. * px); }
  w /= 8.;
  for (int i = 0; i < 24; i++) m += L((vec2(mod(float(i), 4.), floor(float(i) / 4.)) + .5) / vec2(4., 6.));
  m /= 24.;
  // the exposure follows the page a little, and the lamp is uneven
  float thr = clamp(mix(.5, m, .45), .3, .7) + (vn(uv * vec2(3., 4.) + uGen * .61) - .5) * uUneven;
  float v = s + uEdge * (s - w);
  v += (hash(floor(uv * uRes) + uGen * 5.) - .5) * (abs(uKind - 1.) < .5 ? .3 : .05);
  v = 1. / (1. + exp(-(v - thr) * uK));
  float h = hash(floor(uv * uRes) + uGen * 17.);
  if (h > .999) v = 0.;                                                    // toner where there was none
  if (h < .001) v = 1.;
  float col = floor(uv.x * uRes.x);
  if (hash(vec2(col, 3.)) > .996 && hash(vec2(col, floor(uv.y * 60.) + uGen)) > .5) v -= .3;   // a scratch on the drum
  o = vec4(vec3(clamp(v, 0., 1.)), 1.);
}`;

// ---- the page: the new copy comes down over the old one ----
const SHOW = `
uniform sampler2D uCur, uPrev;
uniform vec2 uRes;
uniform float uWipe, uPx;
void main(){
  float y = 1. - uv.y, e = (y - uWipe) * uRes.y / uPx;
  float v = e < 0. ? texture(uCur, uv).r : texture(uPrev, uv).r;
  vec3 col = mix(vec3(.04), vec3(1.), smoothstep(.38, .62, v));
  col *= 1. - .5 * smoothstep(1.5, 0., abs(e)) * step(uWipe, .999) * step(.001, uWipe);
  o = vec4(col, 1.);
}`;

export function mount(host, ctx) {
  const s = stage(host, { maxPx: 1800 });
  if (!s) return null;
  const { glx, gl } = s, q = ctx.params, ac = new AbortController();
  const copyP = glx.program(COPY), showP = glx.program(SHOW);
  // the page is the shape of the screen it was started on
  const asp = s.w / s.h, BW = Math.round(asp < 1 ? 1200 * asp : 1200), BH = Math.round(asp < 1 ? 1200 : 1200 / asp);
  let A = glx.target(BW, BH), B = glx.target(BW, BH);
  glx.clear(A, 1, 1, 1, 1); glx.clear(B, 1, 1, 1, 1);
  const photo = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, photo);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const N = Math.max(3, Math.floor(+q.get('n')) || 44 + Math.floor(R() * 8));
  let alive = true, clock = 0;
  let gen = -1, first = 2, nextAt = 1.2 + R() * 1.5, born = -9, endAt = 0, left = false;
  let have = false, lev = [0, 1], cam = null, asking = false, got = false, gotAt = 0, shootAt = 0;

  // ---- the camera, once ----
  function off() {
    if (!cam) return;
    try { if (cam.stream) for (const t of cam.stream.getTracks()) t.stop(); } catch (e) {}
    if (cam.v && cam.v.srcObject) cam.v.srcObject = null;
    cam = null;
  }
  async function source() {
    if (q.has('src')) {
      const url = new URL(q.get('src'), location.href);
      if (url.origin !== location.origin) return null;
      return new Promise(done => { const im = new Image(); im.onload = () => done({ el: im, w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => done(null); im.src = url.href; });
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } });
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = stream;
      try { await v.play(); } catch (e) {}
      return { v, stream, mirror: true };
    } catch (e) { return null; }
  }
  function grab() {
    const el = cam.v || cam.el, w = cam.v ? cam.v.videoWidth : cam.w, h = cam.v ? cam.v.videoHeight : cam.h;
    if (!w || !h) return false;
    const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH;
    const c = cv.getContext('2d'), k = Math.max(BW / w, BH / h);
    if (cam.mirror) { c.translate(BW, 0); c.scale(-1, 1); }
    c.drawImage(el, (BW - w * k) / 2, (BH - h * k) / 2, w * k, h * k);
    // where its darks and lights are, so that a dim room still makes a picture
    const sm = document.createElement('canvas'); sm.width = 40; sm.height = 56;
    const c2 = sm.getContext('2d'); c2.drawImage(cv, 0, 0, 40, 56);
    const d = c2.getImageData(0, 0, 40, 56).data, lum = [];
    for (let i = 0; i < d.length; i += 4) lum.push((d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255);
    lum.sort((a, b) => a - b);
    let lo = lum[Math.floor(lum.length * .04)], hi = lum[Math.floor(lum.length * .96)];
    if (hi - lo < .2) { const m = (hi + lo) / 2; lo = Math.max(0, m - .1); hi = lo + .2; }
    lev = [lo, 1 / (hi - lo)];
    gl.bindTexture(gl.TEXTURE_2D, photo);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return true;
  }
  // a tap on a canvas is not always a click on a phone, so either will do
  const tap = () => {
    if (asking || have) return;
    asking = true; got = false;
    source().then(r => {
      if (!alive) { cam = r; off(); return; }
      cam = r; got = true; gotAt = clock;
      if (!cam) asking = false;
    });
  };
  addEventListener('pointerup', tap, { signal: ac.signal });
  addEventListener('click', tap, { signal: ac.signal });

  // ---- copies ----
  function copy() {
    const kind = gen < 0 ? first : 0, n = gen + 1, late = Math.max(0, Math.min(1, (n - 16) / 22));
    glx.draw(copyP, {
      uSrc: kind === 1 ? photo : A.tex, uRes: [BW, BH], uA: asp, uKind: kind, uLev: lev, uGen: n + R() * 100,
      uSlip: [.5 + (R() - .5) * .06, .52 + (R() - .5) * .06, .74 + R() * .08, (R() - .5) * .16],
      // late copies are made by a machine that has stopped caring where the page is
      uUneven: .1 + late * .34,
      uRot: n ? (R() - .5) * (.028 + late * .07) : 0, uScale: n ? 1.003 + R() * .012 : 1,
      uShift: n ? [(R() - .5) * (.014 + late * .05), (R() - .5) * (.014 + late * .05)] : [0, 0],
      uWob: [n ? .0015 + R() * .003 + late * .012 : 0, 5 + R() * 9, R() * 6.28],
      uK: (kind === 1 ? 10 : 6) + Math.min(n, 10) * (kind === 1 ? .2 : .62),
      uEdge: n < 5 ? .35 : Math.min(1.35, .35 + (n - 5) * .1),
    }, B);
    [A, B] = [B, A];
    gen = n; born = clock;
  }
  // ---- afterwards: the pieces of the last copy wake up, and they are hungry ----
  let W = null, over = false;
  const D = 2.6;                     // between the joints of a worm, in CSS pixels
  const paint = () => glx.draw(showP, { uCur: A.tex, uPrev: B.tex, uRes: [s.w, s.h], uPx: s.w / innerWidth, uWipe: Math.min(1, (clock - born) / .42) }, null);

  function hatch() {
    const Wc = innerWidth, Hc = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    const raw = new Uint8Array(BW * BH * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.fbo);
    gl.readPixels(0, 0, BW, BH, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // the page at half size, black or not
    const w2 = BW >> 1, h2 = BH >> 1, n2 = w2 * h2, bin = new Uint8Array(n2);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
      const i = (y * 2 * BW + x * 2) * 4;
      bin[y * w2 + x] = raw[i] + raw[i + 4] + raw[i + BW * 4] + raw[i + BW * 4 + 4] < 510 ? 1 : 0;
    }
    const lab = new Int32Array(n2), queue = new Int32Array(n2), seen = new Int32Array(n2), par = new Int32Array(n2);
    let stamp = 0;
    // flood one piece from a point; the last one reached is the farthest, and par leads back
    const flood = (start, mark) => {
      const L0 = lab[start];
      stamp++; let h = 0, t = 0; queue[t++] = start; seen[start] = stamp; par[start] = -1;
      if (mark) lab[start] = mark;
      while (h < t) {
        const p = queue[h++], x = p % w2;
        for (let k = 0; k < 4; k++) {
          if ((k === 0 && x === 0) || (k === 1 && x === w2 - 1)) continue;
          const n = p + (k === 0 ? -1 : k === 1 ? 1 : k === 2 ? -w2 : w2);
          if (n < 0 || n >= n2 || seen[n] === stamp) continue;
          if (mark ? !bin[n] || lab[n] : lab[n] !== L0) continue;
          seen[n] = stamp; par[n] = p; queue[t++] = n;
          if (mark) lab[n] = mark;
        }
      }
      return t;
    };
    const long = [], short = [];
    let id = 0;
    for (let s0 = 0; s0 < n2; s0++) {
      if (!bin[s0] || lab[s0]) continue;
      const area = flood(s0, ++id);
      if (area < 5 || area > 320) continue;
      const pix = Array.from(queue.subarray(0, area));
      const a = queue[flood(pix[area - 1], 0) - 1];
      const b = queue[flood(a, 0) - 1];
      const path = [];
      for (let p = b; p >= 0; p = par[p]) path.push(p);
      if (area > path.length * 6 + 12) continue;            // too much of a lump to be a worm
      (path.length >= 7 ? long : short).push({ pix, path, area });
    }
    const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const cap = ctx.small ? 1300 : 2000;
    const chosen = mix(long).slice(0, Math.round(cap * .75));
    chosen.push(...mix(short).slice(0, cap - chosen.length));
    if (chosen.length < 4) return null;

    const cv = document.createElement('canvas'), food = document.createElement('canvas');
    cv.width = food.width = Math.round(Wc * dpr); cv.height = food.height = Math.round(Hc * dpr);
    const g = cv.getContext('2d'), fg = food.getContext('2d');
    fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
    fg.drawImage(s.canvas, 0, 0, Wc, Hc);
    fg.fillStyle = '#fff';
    const sx = Wc / w2, sy = Hc / h2, list = [];
    for (const c of chosen) {
      // take it off the page, and put it back as something that can move
      for (const p of c.pix) fg.fillRect((p % w2) * sx - 1, Hc - (((p / w2) | 0) + 1) * sy - 1, sx + 2, sy + 2);
      const xs = [], ys = [];
      let lx = 0, ly = 0;
      c.path.forEach((p, k) => {
        const x = (p % w2 + .5) * sx, y = Hc - (((p / w2) | 0) + .5) * sy;
        if (!k || Math.hypot(x - lx, y - ly) >= D || k === c.path.length - 1) { xs.push(x); ys.push(y); lx = x; ly = y; }
      });
      if (xs.length < 2) { const a = R() * 6.28; xs.push(xs[0] + Math.cos(a) * 1.2); ys.push(ys[0] + Math.sin(a) * 1.2); }
      if (R() < .5) { xs.reverse(); ys.reverse(); }
      const w = Math.max(2, Math.min(11, c.area / c.path.length * (sx + sy) * .5 * 1.08));
      list.push({ x: xs, y: ys, w, a: Math.atan2(ys[0] - ys[1], xs[0] - xs[1]), sp: 16 + w * 4 + R() * 12, wake: R() * R() * 14, wf: 5 + R() * 5, ph: R() * 6.28, turn: 0, chew: 0, grow: 0 });
    }
    host.append(cv);
    return { cv, g, food, fg, list, dpr, w: Wc, h: Hc, t0: clock, stop: 0 };
  }

  function crawl(dt) {
    const { g, fg, list } = W, Wc = W.w, Hc = W.h, T = clock - W.t0;
    if (!W.stop && (T > 30 || (T > 16 && list.length < 3))) W.stop = clock;
    const slow = W.stop ? Math.max(0, 1 - (clock - W.stop) / 1.6) : 1;
    // where everyone is
    const cell = 32, cols = Math.ceil(Wc / cell) + 2, grid = new Map();
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      for (let j = 0; j < w.x.length; j++) {
        const k = (((w.y[j] / cell) | 0) + 1) * cols + ((w.x[j] / cell) | 0) + 1;
        let a = grid.get(k); if (!a) grid.set(k, a = []);
        a.push(i, j);
      }
    }
    const bites = [];
    fg.fillStyle = '#fff';
    for (let i = 0; i < list.length && slow > 0; i++) {
      const w = list[i];
      if (T < w.wake) continue;
      const hx = w.x[0], hy = w.y[0], cx = ((hx / cell) | 0) + 1, cy = ((hy / cell) | 0) + 1;
      let best = 2500, bi = -1, bj = -1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const a = grid.get((cy + dy) * cols + cx + dx);
        if (!a) continue;
        for (let k = 0; k < a.length; k += 2) {
          if (a[k] === i) continue;
          const o = list[a[k]], ex = o.x[a[k + 1]] - hx, ey = o.y[a[k + 1]] - hy, d2 = ex * ex + ey * ey;
          if (d2 < best) { best = d2; bi = a[k]; bj = a[k + 1]; }
        }
      }
      let want;
      if (bi >= 0) {
        const o = list[bi], reach = (w.w + o.w) * .5 + .6;
        want = Math.atan2(o.y[bj] - hy, o.x[bj] - hx);
        if (best < reach * reach && w.chew <= 0) { bites.push(i, bi, bj); w.chew = .28; }
      } else {
        w.turn += (R() - .5) * dt * 9; w.turn *= 1 - Math.min(1, dt * 1.5);
        want = w.a + w.turn;
      }
      if (hx < 12) want = 0; else if (hx > Wc - 12) want = Math.PI;
      if (hy < 12) want = Math.PI / 2; else if (hy > Hc - 12) want = -Math.PI / 2;
      const da = Math.atan2(Math.sin(want - w.a), Math.cos(want - w.a));
      w.a += da * Math.min(1, dt * 5) + Math.sin(clock * w.wf + w.ph) * dt * 2.4;
      w.chew -= dt;
      const v = w.sp * slow * (w.chew > 0 ? .4 : 1) * Math.min(1, (T - w.wake) * 2);
      w.x[0] = hx + Math.cos(w.a) * v * dt; w.y[0] = hy + Math.sin(w.a) * v * dt;
      for (let j = 1; j < w.x.length; j++) {
        const ex = w.x[j] - w.x[j - 1], ey = w.y[j] - w.y[j - 1], d = Math.hypot(ex, ey);
        if (d > D) { const k = D / d; w.x[j] = w.x[j - 1] + ex * k; w.y[j] = w.y[j - 1] + ey * k; }
      }
      if (w.grow >= D && w.x.length < 300) { w.grow -= D; const e = w.x.length - 1; w.x.push(w.x[e]); w.y.push(w.y[e]); }
      // whatever of the picture it goes over is eaten too
      fg.beginPath(); fg.arc(w.x[0], w.y[0], w.w * .5 + 1.4, 0, 6.2832); fg.fill();
    }
    if (bites.length) {
      const hit = new Map();
      for (let k = 0; k < bites.length; k += 3) {
        const e = list[bites[k]], o = list[bites[k + 1]];
        let st = hit.get(bites[k + 1]); if (!st) hit.set(bites[k + 1], st = new Set());
        if (st.has(bites[k + 2])) continue;
        st.add(bites[k + 2]);
        e.grow += D * Math.min(3, o.w * o.w / (e.w * e.w));
        e.w = Math.min(13, Math.sqrt(e.w * e.w + o.w * o.w * .05));
      }
      const fresh = [];
      for (const [vi, st] of hit) {
        // bitten through: what is left on either side goes on alone, if it is anything
        const o = list[vi];
        o.dead = true;
        let a = -1;
        for (let j = 0; j <= o.x.length; j++) {
          if (j < o.x.length && !st.has(j)) { if (a < 0) a = j; continue; }
          if (a >= 0 && j - a >= 2) {
            const xs = o.x.slice(a, j), ys = o.y.slice(a, j);
            if (a > 0) { xs.reverse(); ys.reverse(); }
            fresh.push({ ...o, dead: false, x: xs, y: ys, a: a > 0 ? Math.atan2(ys[0] - ys[1], xs[0] - xs[1]) : o.a, wake: Math.min(o.wake, T), ph: R() * 6.28, grow: 0, chew: .3 });
          }
          a = -1;
        }
      }
      W.list = list.filter(w => !w.dead).concat(fresh);
    }
    g.setTransform(W.dpr, 0, 0, W.dpr, 0, 0);
    g.drawImage(W.food, 0, 0, Wc, Hc);
    g.strokeStyle = '#0a0a0a'; g.lineCap = g.lineJoin = 'round';
    for (const w of W.list) {
      g.lineWidth = w.w;
      g.beginPath(); g.moveTo(w.x[0], w.y[0]);
      for (let j = 1; j < w.x.length; j++) g.lineTo(w.x[j], w.y[j]);
      g.stroke();
    }
    return W.stop && clock - W.stop > 4;
  }
  function begin(kind) { first = kind; gen = -1; nextAt = clock + .3; endAt = 0; over = false; if (W) { W.cv.remove(); W = null; } }

  const stop = loop((t, dt) => {
    clock += dt;
    s.fit();
    if (asking && got && cam) {
      // a camera needs a moment to find its exposure; the white page is its lamp
      if (!shootAt && ((!cam.v || cam.v.videoWidth) && clock - gotAt > .9 || clock - gotAt > 4)) {
        shootAt = clock + .5;
        if (W) { W.cv.remove(); W = null; }
        glx.clear(A, 1, 1, 1, 1); glx.clear(B, 1, 1, 1, 1); born = -9;
      }
      if (shootAt && clock > shootAt) {
        try { have = grab(); } catch (e) { have = false; }
        off(); asking = false; shootAt = 0;
        begin(have ? 1 : 2);
      }
    } else if (gen < N - 1) {
      if (clock >= nextAt) { copy(); nextAt = clock + (ctx.reduce ? 1.4 : Math.max(.5, 1.6 - gen * .1)); }
    } else if (!over) {
      if (!endAt) endAt = clock + 1.8;
      if (!W && clock > endAt) {
        try { W = ctx.reduce ? null : hatch(); } catch (e) { W = null; }
        if (!W) over = true;
      }
      if (W && crawl(dt)) over = true;
      if (over) endAt = clock + (W ? 0 : 2);
    } else {
      if (clock > endAt && have && !left) { left = true; ctx.leave(); }
      if (clock > endAt + (have ? 6 : 1.5)) { have = false; left = false; begin(2); }
    }
    if (!W) paint();
  });

  return {
    canvas: s.canvas,
    busy: () => asking || (have && !over),
    dispose() { alive = false; stop(); ac.abort(); off(); s.lose(); },
  };
}

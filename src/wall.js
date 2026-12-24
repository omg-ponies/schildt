// Wallpaper. The pattern gets up and leaves, one motif at a time, then all at once.
const WALL_FS = `
uniform sampler2D uGrid;
uniform vec2 uDim;
uniform float uAspect, uCell, uAA;
uniform vec3 uBg, uA, uB;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main(){
  vec2 p = vec2(uv.x * uAspect, 1. - uv.y);
  float row = floor(p.y / uCell);
  float off = mod(row, 2.) * .5;
  float cf = p.x / uCell - off + 1.;
  float col = floor(cf);
  vec2 c = vec2((col - .5 + off) * uCell, (row + .5) * uCell);
  float d = length(p - c) / uCell;
  float here = texture(uGrid, (vec2(col, row) + .5) / uDim).r;

  vec3 bg = uBg * (.955 + .045 * step(.5, fract(p.x / uCell * 5.)));
  vec2 f = fract(vec2(cf, p.y / uCell));
  vec2 k = min(f, 1. - f);
  bg = mix(bg, uA, .45 * (1. - smoothstep(.055 - uAA, .055 + uAA, k.x + k.y)));
  bg *= .95 + .05 * hash(floor(p * 420.));
  vec2 e = uv - .5;
  bg *= 1. - .32 * dot(e, e);

  float m = 1. - smoothstep(.3 - uAA, .3 + uAA, d);
  vec3 mot = mix(uA, uB, 1. - smoothstep(.2 - uAA, .2 + uAA, d));
  mot = mix(mot, uA, 1. - smoothstep(.075 - uAA, .075 + uAA, d));
  vec3 ghost = bg * 1.1 + .025;
  o = vec4(mix(bg, mix(ghost, mot, here), m), 1.);
}`;

const PALS = [
  { bg: [.79, .7, .34], a: [.45, .27, .15], b: [.92, .87, .7] },
  { bg: [.5, .64, .6], a: [.17, .29, .32], b: [.92, .86, .7] },
  { bg: [.84, .62, .6], a: [.5, .2, .27], b: [.96, .9, .82] },
  { bg: [.62, .6, .78], a: [.24, .2, .42], b: [.93, .9, .78] },
];
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(',')})`;

export function createWall(E) {
  const gl = E.gl;
  const prog = E.glx.program(WALL_FS);
  const pal = PALS[Math.floor(Math.random() * PALS.length)];
  const CELL = .155, R = .3 * CELL, LEG = .27 * CELL;
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let COLS, ROWS, grid, taken, dirty, present, walkers, mode, gap, timer, pause;

  function build() {
    COLS = Math.floor(E.aspect / CELL) + 2;
    ROWS = Math.ceil(1 / CELL);
    grid = new Uint8Array(COLS * ROWS).fill(255);
    taken = new Uint8Array(COLS * ROWS);
    present = COLS * ROWS;
    walkers = [];
    mode = 'leave'; gap = 4.5; timer = 2.5 + Math.random() * 3; pause = 0;
    dirty = true;
  }
  build();

  const cx = (col, row) => (col - .5 + (row % 2) * .5) * CELL;
  const cy = row => (row + .5) * CELL;

  function leave(i) {
    const col = i % COLS, row = Math.floor(i / COLS);
    grid[i] = 0; present--; dirty = true;
    const x = cx(col, row);
    let dir = x < E.aspect / 2 ? -1 : 1;
    if (Math.random() < .25) dir = -dir;
    walkers.push({ i, x, y: cy(row), mode: 'wake', t: 0, lift: 0, dir, ph: Math.random() * 6, sp: .13 + Math.random() * .1 });
  }

  function arrive(i) {
    const col = i % COLS, row = Math.floor(i / COLS);
    const tx = cx(col, row);
    const dir = Math.random() < .5 ? 1 : -1;
    taken[i] = 1;
    walkers.push({ i, x: dir > 0 ? -CELL : E.aspect + CELL, y: cy(row), tx, mode: 'come', t: 0, lift: 1, dir, ph: Math.random() * 6, sp: .15 + Math.random() * .1 });
  }

  function pick(want) {
    for (let n = 0; n < 40; n++) {
      const i = Math.floor(Math.random() * grid.length);
      if (want ? grid[i] : (!grid[i] && !taken[i])) return i;
    }
    for (let i = 0; i < grid.length; i++) if (want ? grid[i] : (!grid[i] && !taken[i])) return i;
    return -1;
  }

  function update(dt) {
    // being looked at is reason enough to go
    if (E.pointer.idle < .15) {
      const px = E.pointer.x * E.aspect, py = 1 - E.pointer.y;
      const row = Math.floor(py / CELL), col = Math.floor(px / CELL - (row % 2) * .5 + 1);
      if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
        const i = row * COLS + col;
        if (grid[i] && Math.hypot(px - cx(col, row), py - cy(row)) < R * 1.1) leave(i);
      }
    }

    timer -= dt;
    if (mode === 'leave') {
      if (timer <= 0 && walkers.length < 30) {
        const i = pick(true);
        if (i >= 0) leave(i);
        gap = Math.max(.22, gap * .9);
        timer = gap * (.4 + Math.random());
      }
      if (present < grid.length * .08) { mode = 'empty'; pause = 10 + Math.random() * 14; }
    } else if (mode === 'empty') {
      pause -= dt;
      if (pause <= 0) { mode = 'return'; gap = 1.4; timer = 0; }
    } else if (mode === 'return') {
      if (timer <= 0 && walkers.length < 30) {
        const i = pick(false);
        if (i >= 0) arrive(i);
        else if (!walkers.length) { mode = 'full'; pause = 14 + Math.random() * 22; }
        gap = Math.max(.2, gap * .92);
        timer = gap * (.4 + Math.random());
      }
    } else {
      pause -= dt;
      if (pause <= 0) { mode = 'leave'; gap = 4.5; timer = 0; }
    }

    for (let n = walkers.length - 1; n >= 0; n--) {
      const w = walkers[n];
      w.t += dt;
      if (w.mode === 'wake') {
        if (w.t > .7) w.lift = Math.min(1, (w.t - .7) / .22);
        if (w.t > 1.05) w.mode = 'go';
      } else if (w.mode === 'go') {
        w.x += w.dir * w.sp * dt;
        w.ph += w.sp * dt / (.13 * CELL);
        if (w.x < -CELL || w.x > E.aspect + CELL) walkers.splice(n, 1);
      } else if (w.mode === 'come') {
        w.x += w.dir * w.sp * dt;
        w.ph += w.sp * dt / (.13 * CELL);
        if ((w.tx - w.x) * w.dir <= 0) { w.x = w.tx; w.mode = 'sit'; w.t = 0; }
      } else {
        w.lift = Math.max(0, 1 - w.t / .22);
        if (w.t > .3) {
          grid[w.i] = 255; taken[w.i] = 0; present++; dirty = true;
          walkers.splice(n, 1);
        }
      }
    }
  }

  function draw(dst) {
    if (dirty) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, COLS, ROWS, 0, gl.RED, gl.UNSIGNED_BYTE, grid);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      dirty = false;
    }
    E.glx.draw(prog, {
      uGrid: tex, uDim: [COLS, ROWS], uAspect: E.aspect, uCell: CELL, uAA: 1.2 / (E.h * CELL),
      uBg: pal.bg, uA: pal.a, uB: pal.b,
    }, dst);
  }

  function drawCast(ctx) {
    const A = css(pal.a), B = css(pal.b);
    for (const w of walkers) {
      const moving = w.mode === 'go' || w.mode === 'come';
      const shake = w.mode === 'wake' && w.t < .7 ? Math.sin(w.t * 46) * .018 * CELL * Math.min(1, w.t * 3) : 0;
      const bob = moving ? Math.abs(Math.sin(w.ph)) * .03 * CELL : 0;
      const bx = w.x + shake, by = w.y - LEG * w.lift - bob, g = w.y + R;
      if (w.lift > 0) {
        ctx.strokeStyle = A; ctx.lineWidth = .04 * CELL; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let k = 0; k < 2; k++) {
          const ph = w.ph + k * Math.PI;
          const hx = bx + (k ? .1 : -.1) * CELL, hy = by + R * .8;
          const fx = moving ? bx + Math.sin(ph) * .15 * CELL * w.dir : hx;
          const fy = Math.min(g, hy + LEG * w.lift * 1.1) - (moving ? Math.max(0, Math.cos(ph)) * .06 * CELL : 0);
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(fx, fy); ctx.lineTo(fx + w.dir * .07 * CELL, fy); ctx.stroke();
        }
      }
      ctx.fillStyle = A; ctx.beginPath(); ctx.arc(bx, by, R, 0, 7); ctx.fill();
      ctx.fillStyle = B; ctx.beginPath(); ctx.arc(bx, by, .2 * CELL, 0, 7); ctx.fill();
      ctx.fillStyle = A; ctx.beginPath(); ctx.arc(bx, by, .075 * CELL, 0, 7); ctx.fill();
    }
  }

  return { update, draw, drawCast, resize: build, get cast() { return walkers.length > 0; } };
}

import { createGL } from '../gl.js';
import { createPelt } from '../pelt.js';
import { createSky } from '../sky.js';
import { createCopier } from '../copier.js';
import { createPaint } from '../paint.js';
import { createCursor } from '../cursor.js';
import { createCast } from '../cast.js';
import { createHamsters } from '../hamster.js';
import { createEyes } from '../eyes.js';
import { createWall } from '../wall.js';
import { createCroc } from '../croc.js';
import { createGravity } from '../gravity.js';
import { createInflate } from '../inflate.js';
import { createWind } from '../wind.js';
import { createCodec } from '../codec.js';
import { createMitosis } from '../mitosis.js';
import { createOvation } from '../ovation.js';
import { createFrost } from '../frost.js';
import { createShelf } from '../shelf.js';
import { createWalker } from '../walker.js';
import { createSediment } from '../sediment.js';
import { createTime } from '../timetex.js';
import { createTally } from '../tally.js';

const BLIT_FS = `uniform sampler2D uTex; void main(){ o = vec4(texture(uTex, uv).rgb, 1.); }`;

const rnd = (a, b) => a + Math.random() * (b - a);

// The original piece, now one world among many: fur, sky, wallpaper, wind tunnel, frost
// and shelf, with their cast and their picture-wide verbs.
export function mount(host, ctx) {
  const q = ctx.params;
  const canvas = document.createElement('canvas');
  const overlay = document.createElement('canvas');
  canvas.className = 'px';
  overlay.style.pointerEvents = 'none';
  host.append(canvas, overlay);
  const glx = createGL(canvas);
  if (!glx) return null;
  const ac = new AbortController();
  const addEventListener = (type, fn) => window.addEventListener(type, fn, { signal: ac.signal });
  let alive = true;
  {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 600;
  const thuds = [];
  const E = {
    gl: glx.gl, glx, w: 0, h: 0, aspect: 1, t: 0, signal: ac.signal,
    pointer: { x: .5, y: .5, idle: 0, down: false },
    splats: [],
    splat(x, y, vx, vy, raw) {
      if (!raw) {
        const m = Math.hypot(vx, vy);
        if (m < .05) return;
        const k = Math.min(1, m / 1.2) / m;
        vx *= k; vy *= k;
      }
      if (E.splats.length < 8) E.splats.push({ x, y, vx, vy });
    },
    thud(x, power) { for (const f of thuds) f(x, power); },
  };

  // Layers: scene -> paint (melts one scene into the next) -> cast -> picture-wide verbs -> copier -> screen.
  let T0 = null, T1 = null, T2 = null, P0 = null, P1 = null;
  const blit = glx.program(BLIT_FS);
  const LONG = small ? 520 : 760;

  function size() {
    const W = innerWidth, H = innerHeight;
    const k = LONG / Math.max(W, H);
    const w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
    if (w === E.w && h === E.h) return false;
    E.w = w; E.h = h; E.aspect = w / h;
    canvas.width = w; canvas.height = h;
    for (const t of [T0, T1, T2, P0, P1]) glx.free(t);
    T0 = glx.target(w, h); T1 = glx.target(w, h); T2 = glx.target(w, h);
    P0 = glx.target(w, h); P1 = glx.target(w, h);
    return true;
  }
  size();

  const scenes = {
    pelt: createPelt(E, { eye: q.has('eye') }),
    sky: createSky(E, { drop: q.has('drop') }),
    wall: createWall(E),
    wind: createWind(E),
    frost: createFrost(E),
    shelf: createShelf(E),
  };
  const names = Object.keys(scenes);
  let cur = scenes[q.get('scene')] ? q.get('scene') : names[Math.floor(Math.random() * names.length)];
  let next = null;
  const other = () => { const o = names.filter(n => n !== cur); return o[Math.floor(Math.random() * o.length)]; };

  const copier = createCopier(E);
  const paint = createPaint(E);
  const cast = createCast(E);
  const hamsters = createHamsters(E);
  const eyes = createEyes(E, hamsters);
  const croc = createCroc(E);
  const gravity = createGravity(E);
  const inflate = createInflate(E);
  const codec = createCodec(E);
  const mitosis = createMitosis(E);
  const ovation = createOvation(E);
  const walker = createWalker(E);
  const sediment = createSediment(E);
  const time = createTime(E, hamsters);
  const tally = createTally(E);
  E.floorAt = x => sediment.ground(x);
  E.cheer = () => { clapAt = E.t + .2; };
  // a phone has no arrow to grow legs: only where the main pointer is a mouse, and never again once a finger has touched
  let cursor = reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches ? null : createCursor(E, overlay);
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !cursor) return;
    cursor = null;
    overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height);
    document.documentElement.style.cursor = '';
  }, { signal: ac.signal });
  thuds.push(hamsters.thud);
  thuds.push(() => { if (Math.random() < .6) clapAt = E.t + .5; });

  addEventListener('resize', () => {
    if (!size()) return;
    for (const n of names) scenes[n].resize();
    copier.resize();
    if (paint.active) { paint.stop(); cur = next; next = null; }
    if (codec.active) codec.stop();
    if (tally.active) tally.stop();
    time.resize();
  });

  let lastX = 0, lastY = 0, lastT = 0, has = false;
  let clicks = 0, clickNeed = 3 + Math.floor(Math.random() * 6), clapAt = 1e9;
  function move(e) {
    const x = e.clientX / innerWidth, y = 1 - e.clientY / innerHeight;
    const now = performance.now();
    if (has) {
      const dt = Math.max(1, now - lastT) / 1000;
      E.splat(x, y, (x - lastX) * E.aspect / dt, (y - lastY) / dt);
    }
    lastX = x; lastY = y; lastT = now; has = true;
    E.pointer.x = x; E.pointer.y = y; E.pointer.idle = 0;
  }
  addEventListener('pointermove', move);
  addEventListener('pointerdown', e => {
    has = false; move(e); E.pointer.down = true;
    sediment.burst(E.pointer.x * E.aspect, 1 - E.pointer.y);
    if (++clicks >= clickNeed) { clicks = 0; clickNeed = 3 + Math.floor(Math.random() * 8); clapAt = E.t + .3; }
  });
  const up = () => { E.pointer.down = false; has = false; };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);

  // What happens when. Times are seconds since load.
  // One picture-wide verb runs at a time; which one is drawn from a bag so they all come round.
  const verbs = {
    copy: { on: () => copier.active, go: () => copier.start() },
    paint: { on: () => paint.active, go: () => { next = other(); paint.start(); } },
    fall: { on: () => gravity.active, go: () => gravity.start() },
    mosh: { on: () => codec.active, go: () => codec.start() },
    split: { on: () => mitosis.active, go: () => mitosis.start() },
    time: { on: () => time.active, go: () => time.start('split') },
    tally: { on: () => tally.active, go: () => tally.start() },
  };
  const verbNames = Object.keys(verbs);
  const forced = verbNames.filter(n => q.has(n));
  let bag = [];
  const busy = () => verbNames.some(n => verbs[n].on());
  function draw() {
    if (forced.length) return forced.shift();
    if (!bag.length) bag = verbNames.slice().sort(() => Math.random() - .5);
    return bag.pop();
  }

  const HAM_MAX = small ? 5 : 8;
  const due = {
    verb: forced.length ? 2 : rnd(30, 60),
    ham: q.has('ham') ? 1 : rnd(6, 16),
    eyes: q.has('eyes') ? 3 : rnd(18, 45),
    croc: q.has('croc') ? 1.5 : rnd(40, 100),
    puff: q.has('puff') ? 1.5 : rnd(45, 120),
    clap: q.has('clap') ? 2 : rnd(50, 140),
    walk: q.has('walk') ? 1 : rnd(15, 50),
    rewind: q.has('rewind') ? 9 : rnd(150, 500),
  };

  function schedule() {
    if (E.t > due.ham) {
      if (hamsters.list.length < HAM_MAX) hamsters.spawn();
      else hamsters.release();
      due.ham = E.t + (q.has('ham') ? 1.6 : rnd(18, 50));
    }
    if (E.t > due.eyes) {
      if (eyes.count < 3) eyes.add();
      due.eyes = E.t + (q.has('eyes') ? 5 : rnd(16, 40));
    }
    if (E.t > due.croc) {
      croc.start();
      due.croc = E.t + rnd(70, 190);
    }
    if (E.t > due.puff && !inflate.active && !gravity.active && !mitosis.active) {
      inflate.start();
      due.puff = E.t + rnd(60, 150);
    }
    if (E.t > due.clap || E.t > clapAt) {
      ovation.start();
      clapAt = 1e9;
      due.clap = E.t + rnd(70, 180);
    }
    if (E.t > due.walk) { walker.start(); due.walk = 1e9; }
    if (E.t > due.rewind && !busy() && time.start('rewind')) due.rewind = E.t + rnd(200, 600);
    if (busy()) due.verb = Math.max(due.verb, E.t + rnd(14, 40));
    else if (E.t > due.verb) {
      const n = draw();
      if (verbs[n].go() !== false) due.verb = E.t + rnd(14, 40);
      else if (q.has(n)) forced.unshift(n);
    }
  }

  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - prev) / 1000);
    prev = now;
    E.t += dt;
    E.pointer.idle += dt;
    schedule();

    if (cursor) cursor.update(dt);
    croc.update(dt);
    inflate.update(dt);
    ovation.update(dt);
    walker.update(dt);
    sediment.update(dt);
    const push = croc.pushers();
    const p = cursor ? cursor.pos() : null;
    if (p) push.push({ k: 'p', x: p.x / innerHeight, y: p.y / innerHeight, r: .035 });
    else if (E.pointer.down) push.push({ k: 'p', x: E.pointer.x * E.aspect, y: 1 - E.pointer.y, r: .035 });
    hamsters.setPushers(push);
    E.wind = (!paint.active && scenes[cur].wind) || 0;
    E.hold = !paint.active && !!scenes[cur].still;
    hamsters.update(dt);
    eyes.update(dt);

    // things the wind has to go around: the pointer first, then whoever is on stage
    const ob = [];
    if (p) ob.push({ x: p.x / innerHeight, y: p.y / innerHeight, r: .05 });
    else ob.push({ x: E.pointer.x * E.aspect, y: 1 - E.pointer.y, r: .05 });
    for (const b of hamsters.list) ob.push(b);
    for (const c of push) if (c.k !== 'p') ob.push(c);
    E.obstacles = ob;

    let pic = T0;
    if (paint.active) {
      // the old scene is frozen as pigment; the next one runs behind it
      scenes[next].update(dt);
      scenes[next].draw(T1);
      const done = paint.render(T0, T1, T2, dt);
      pic = T2;
      if (done) { cur = next; next = null; }
    } else {
      scenes[cur].update(dt);
      scenes[cur].draw(T0);
    }

    const sc = paint.active ? null : scenes[cur];
    if (hamsters.list.length || eyes.count || croc.active || ovation.active || walker.active || sediment.active || (sc && sc.cast)) {
      const ctx = cast.begin();
      if (sc && sc.cast) sc.drawCast(ctx);
      sediment.draw(ctx);
      croc.draw(ctx);
      hamsters.draw(ctx);
      walker.draw(ctx);
      eyes.draw(ctx);
      ovation.draw(ctx);
      cast.end(pic);
    }
    time.record(pic, dt);

    const flip = () => (pic === P0 ? P1 : P0);
    if (inflate.active) { const d = flip(); inflate.render(pic, d); pic = d; }
    if (codec.active) { const d = flip(); if (codec.render(pic, d, dt) === 'cut') cur = other(); pic = d; }
    if (time.active) { const d = flip(); time.render(pic, d, dt); pic = d; }
    if (tally.active) { const d = flip(); tally.render(pic, d, dt); pic = d; }
    if (mitosis.active) { const d = flip(); mitosis.render(pic, d, dt); pic = d; }
    if (gravity.active) { const d = flip(); gravity.render(pic, d, dt); pic = d; }
    if (copier.active) copier.render(pic, dt);
    else glx.draw(blit, { uTex: pic.tex }, null);

    if (cursor) cursor.draw();
    if (alive) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {
    canvas,
    dispose() {
      alive = false;
      ac.abort();
      document.documentElement.style.cursor = '';
      const lose = glx.gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    },
  };
  }
}

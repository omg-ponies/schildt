// Time is a texture. The last few seconds of the picture are kept as tiles in one big
// texture, so any pixel can show any recent moment.
const COLS = 8, ROWS = 6, N = COLS * ROWS, FPS = 8;

const COPY_FS = `uniform sampler2D uTex; void main(){ o = vec4(texture(uTex, uv).rgb, 1.); }`;

const TRAIL_FS = `
uniform sampler2D uT;
uniform vec3 uP;
uniform float uDt, uAspect;
void main(){
  vec2 d = (uv - uP.xy) * vec2(uAspect, 1.);
  o = vec4(max(texture(uT, uv).r - uDt / 2.6, uP.z * exp(-dot(d, d) / .006)), 0., 0., 1.);
}`;

const PLAY_FS = `
uniform sampler2D uLive, uHist, uTrail;
uniform float uHead, uSide, uAll, uT;
const float COLS = 8., ROWS = 6., N = 48.;
vec3 tile(vec2 q, float i){
  i = mod(i, N);
  vec2 c = vec2(mod(i, COLS), floor(i / COLS));
  return texture(uHist, (c + clamp(q, .004, .996)) / vec2(COLS, ROWS)).rgb;
}
void main(){
  float seam = uv.x + .012 * sin(uv.y * 9. + uT * 1.3);
  float delay = uAll + uSide * smoothstep(.49, .51, seam) + texture(uTrail, uv).r * 14.;
  delay = min(delay, N - 3.);
  float f = uHead - max(delay, 1.);
  float i0 = floor(f);
  vec3 past = mix(tile(uv, i0), tile(uv, i0 + 1.), f - i0);
  vec3 c = mix(texture(uLive, uv).rgb, past, smoothstep(.5, 1.5, delay));
  c *= 1. - .5 * (1. - smoothstep(0., .004, abs(seam - .5))) * min(1., uSide * .3);
  o = vec4(c, 1.);
}`;

export function createTime(E, hamsters) {
  const copy = E.glx.program(COPY_FS);
  const trailP = E.glx.program(TRAIL_FS);
  const play = E.glx.program(PLAY_FS);
  let atlas = null, TA = null, TB = null, tw = 0, th = 0;
  let count = 0, acc = 0, st = null;
  const snaps = [];

  function resize() {
    E.glx.free(atlas); E.glx.free(TA); E.glx.free(TB);
    tw = Math.floor(E.w / 2); th = Math.floor(E.h / 2);
    atlas = E.glx.target(tw * COLS, th * ROWS);
    TA = E.glx.target(Math.ceil(E.w / 4), Math.ceil(E.h / 4));
    TB = E.glx.target(Math.ceil(E.w / 4), Math.ceil(E.h / 4));
    count = 0; snaps.length = 0; st = null;
  }
  resize();

  // called every frame with the finished picture, whether or not anything is being shown
  function record(pic, dt) {
    acc += dt;
    if (acc < 1 / FPS) return;
    acc = Math.min(acc - 1 / FPS, 1 / FPS);
    const i = count % N;
    E.glx.draw(copy, { uTex: pic.tex }, atlas, [(i % COLS) * tw, Math.floor(i / COLS) * th, tw, th]);
    snaps[i] = hamsters.snap();
    count++;
  }

  function start(mode) {
    if (st || count < N) return false;
    st = { mode: mode || 'split', t: 0 };
    return true;
  }

  function render(src, dst, dt) {
    st.t += dt;
    const head = count - 1 + acc * FPS;
    let side = 0, all = 0, done = false;
    if (st.mode === 'split') {
      // the right half runs backwards for a while, then has to catch up
      const P = 2.75, e = st.t % (2 * P);
      side = (e < P ? e : 2 * P - e) * 2 * FPS;
      done = st.t >= 4 * P;
    } else {
      const k = Math.min(1, st.t / 1.7);
      all = k * k * (3 - 2 * k) * (N - 4);
      if (k >= 1) {
        const s = snaps[(count - (N - 4) + N * 4) % N];
        if (s) hamsters.restore(s);
        done = true;
      }
    }
    const moved = E.pointer.idle < .1 && E.pointer.down ? 1 : E.pointer.idle < .05 ? .6 : 0;
    E.glx.draw(trailP, { uT: TA.tex, uP: [E.pointer.x, E.pointer.y, st.mode === 'split' ? moved : 0], uDt: dt, uAspect: E.aspect }, TB);
    [TA, TB] = [TB, TA];
    E.glx.draw(play, { uLive: src.tex, uHist: atlas.tex, uTrail: TA.tex, uHead: head, uSide: side, uAll: all, uT: E.t }, dst);
    if (done) { st = null; E.glx.clear(TA, 0, 0, 0, 1); }
  }

  return { record, start, render, resize, get active() { return !!st; }, get ready() { return count >= N; } };
}

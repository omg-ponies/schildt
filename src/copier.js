const TRANSFER_FS = `
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uLive, uRot, uScale, uThr, uK, uEdge, uGen, uAspect;
float L(vec2 q){
  if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return .04;
  vec3 c = texture(uSrc, q).rgb;
  return uLive > .5 ? dot(c, vec3(.299, .587, .114)) * 1.5 : c.r;
}
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main(){
  vec2 c = uv - .5;
  c.x *= uAspect;
  float cs = cos(uRot), sn = sin(uRot);
  c = mat2(cs, -sn, sn, cs) * c * uScale;
  c.x /= uAspect;
  vec2 q = c + .5;
  vec2 px = 1. / uRes;
  float s = L(q) * 2., w = 0.;
  for (int i = 0; i < 4; i++) {
    float a = float(i) * 1.5708 + .4;
    s += L(q + vec2(cos(a), sin(a)) * 1.2 * px);
  }
  s /= 6.;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854;
    w += L(q + vec2(cos(a), sin(a)) * 5. * px);
  }
  w /= 8.;
  float v = s + uEdge * (s - w);
  v = 1. / (1. + exp(-(v - uThr) * uK));
  float h = hash(floor(uv * uRes) + uGen * 17.);
  if (h > .9975) v = 0.;
  if (h < .0015) v = 1.;
  v -= .03 * (.5 + .5 * sin(uv.x * uRes.x * .35 + uGen * 2.));
  vec2 ed = abs(uv - .5);
  v -= smoothstep(.44, .5, max(ed.x, ed.y)) * .7;
  o = vec4(vec3(clamp(v, 0., 1.)), 1.);
}`;

const MAZE_FS = `
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uPh;
void main(){
  vec2 px = 1. / uRes;
  float c = texture(uSrc, uv).r;
  float s = c * 2., w = 0.;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854 + uPh;
    s += texture(uSrc, uv + vec2(cos(a), sin(a)) * 2.2 * px).r;
  }
  s /= 10.;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * .5236 - uPh * .5;
    w += texture(uSrc, uv + vec2(cos(a), sin(a)) * 6. * px).r;
  }
  w /= 12.;
  float n = 1. / (1. + exp(-((s - w) * 42. + (.5 - w) * 3.)));
  o = vec4(vec3(mix(c, n, .18)), 1.);
}`;

const SHOW_FS = `
uniform sampler2D uL, uR, uScene;
uniform vec2 uRes;
uniform float uBar, uRLive, uBarOn, uOut;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 ink(float v){
  vec3 paper = vec3(.93, .91, .84) * (.97 + .03 * hash(floor(uv * uRes)));
  return mix(vec3(.07, .07, .08), paper, v);
}
void main(){
  vec3 c;
  if (uv.x < uBar) c = ink(texture(uL, uv).r);
  else c = uRLive > .5 ? texture(uR, uv).rgb : ink(texture(uR, uv).r);
  float d = uv.x - uBar;
  c += vec3(.72, 1., .84) * (exp(-d * d / .00012) * .8 + exp(-d * d / .005) * .22) * uBarOn;
  if (uOut > 0.) {
    float m = smoothstep(-.1, .1, texture(uL, uv).r - (1.15 - uOut * 1.4));
    c = mix(c, texture(uScene, uv).rgb, m);
  }
  o = vec4(c, 1.);
}`;

const GENS = 6;

export function createCopier(E) {
  const transfer = E.glx.program(TRANSFER_FS);
  const maze = E.glx.program(MAZE_FS);
  const show = E.glx.program(SHOW_FS);
  let A = null, B = null, st = null;

  function alloc() {
    E.glx.free(A); E.glx.free(B);
    A = E.glx.target(E.w, E.h);
    B = E.glx.target(E.w, E.h);
  }

  function start() {
    if (st) return;
    alloc();
    st = { gen: 0, phase: 'scan', t: 0, prev: -.03, rot: 0, ph: 0 };
  }

  function resize() { if (st) { st = null; } }

  function render(scene, dt) {
    const gl = E.gl, res = [E.w, E.h];
    st.t += dt;
    if (st.phase === 'scan') {
      const dur = st.gen === 0 ? 5.5 : 2.4;
      const bar = -.03 + 1.06 * Math.min(1, st.t / dur);
      const x0 = Math.max(0, Math.floor(st.prev * E.w) - 1);
      const x1 = Math.min(E.w, Math.ceil(bar * E.w) + 1);
      const live = st.gen === 0;
      if (x1 > x0) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(x0, 0, x1 - x0, E.h);
        E.glx.draw(transfer, {
          uSrc: live ? scene.tex : A.tex, uRes: res, uLive: live ? 1 : 0, uAspect: E.aspect,
          uRot: live ? 0 : st.rot, uScale: live ? 1 : 1 / 1.022,
          uThr: live ? .5 : .52 + .07 * st.gen, uK: live ? 13 : 16, uEdge: live ? 1.6 : .8, uGen: st.gen,
        }, B);
        gl.disable(gl.SCISSOR_TEST);
      }
      st.prev = bar;
      E.glx.draw(show, { uL: B.tex, uR: live ? scene.tex : A.tex, uRes: res, uBar: bar, uRLive: live ? 1 : 0, uBarOn: 1, uOut: 0 }, null);
      if (st.t >= dur) { [A, B] = [B, A]; st.phase = 'hold'; st.t = 0; }
    } else if (st.phase === 'hold') {
      E.glx.draw(show, { uL: A.tex, uR: A.tex, uRes: res, uBar: 2, uRLive: 0, uBarOn: 0, uOut: 0 }, null);
      if (st.t > .7) {
        st.gen++;
        st.t = 0; st.prev = -.03;
        st.rot = (Math.random() < .5 ? -1 : 1) * (.004 + Math.random() * .009);
        st.phase = st.gen > GENS ? 'maze' : 'scan';
      }
    } else {
      st.ph += dt * .35;
      E.glx.draw(maze, { uSrc: A.tex, uRes: res, uPh: st.ph }, B);
      [A, B] = [B, A];
      const out = Math.max(0, Math.min(1, (st.t - 5) / 6));
      E.glx.draw(show, { uL: A.tex, uR: A.tex, uScene: scene.tex, uRes: res, uBar: 2, uRLive: 0, uBarOn: 0, uOut: out }, null);
      if (st.t > 11) { st = null; E.glx.free(A); E.glx.free(B); A = B = null; }
    }
  }

  return { start, render, resize, get active() { return !!st; } };
}

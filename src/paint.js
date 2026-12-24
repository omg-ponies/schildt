// Whatever is on screen turns out to be wet paint. rgb = pigment, a = film thickness.
const INIT_FS = `
uniform sampler2D uSrc;
uniform float uSeed, uAspect;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(vec2(i, uSeed)), hash(vec2(i + 1., uSeed)), f); }
void main(){
  float x = uv.x * uAspect;
  float h = .5 * n1(x * 7.) + .3 * n1(x * 19. + 5.) + .2 * n1(x * 43. + 11.);
  h = .42 + .58 * smoothstep(.2, .8, h);
  h *= .9 + .1 * hash(floor(uv * 90.) + uSeed);
  o = vec4(texture(uSrc, uv).rgb, h);
}`;

const STEP_FS = `
uniform sampler2D uP;
uniform vec2 uRes;
uniform float uDt, uSpeed;
void main(){
  vec2 px = 1. / uRes;
  float h = texture(uP, uv).a;
  float hl = texture(uP, uv - vec2(px.x * 2., 0.)).a, hr = texture(uP, uv + vec2(px.x * 2., 0.)).a;
  float hs = (h * 2. + hl + hr) * .25;
  float v = uSpeed * (hs * hs + .035);
  vec2 src = uv + vec2((hr - hl) * .0015, v * uDt);
  vec4 c = src.y > 1. ? vec4(0.) : texture(uP, src);
  c.a = max(0., c.a - (c.a < .16 ? .22 : 0.) * uDt);
  o = c;
}`;

const SHOW_FS = `
uniform sampler2D uP, uNext;
uniform vec2 uRes;
void main(){
  vec2 px = 1. / uRes;
  vec4 c = texture(uP, uv);
  float up = texture(uP, uv + vec2(0., px.y * 2.)).a, dn = texture(uP, uv - vec2(0., px.y * 2.)).a;
  float lf = texture(uP, uv - vec2(px.x * 2., 0.)).a, rt = texture(uP, uv + vec2(px.x * 2., 0.)).a;
  float al = smoothstep(.03, .14, c.a);
  vec2 g = vec2(rt - lf, up - dn);
  vec3 pig = c.rgb;
  float edge = smoothstep(.0, .5, length(g)) * al;
  pig *= 1. - .35 * edge;
  pig += vec3(1.) * smoothstep(.12, .5, -g.y + g.x * .4) * .22 * al;
  vec3 nx = texture(uNext, uv).rgb;
  nx *= 1. - .3 * smoothstep(.0, .12, c.a) * (1. - al);
  o = vec4(mix(nx, pig, al), 1.);
}`;

export function createPaint(E) {
  const init = E.glx.program(INIT_FS);
  const step = E.glx.program(STEP_FS);
  const show = E.glx.program(SHOW_FS);
  let A = null, B = null, st = null;

  function start() {
    if (st) return;
    A = E.glx.target(E.w, E.h);
    B = E.glx.target(E.w, E.h);
    st = { t: 0, fresh: true };
  }

  function stop() {
    E.glx.free(A); E.glx.free(B);
    A = B = null; st = null;
  }

  // from: frozen picture (used on the first frame only), next: live scene behind, dst: output
  function render(from, next, dst, dt) {
    if (st.fresh) {
      E.glx.draw(init, { uSrc: from.tex, uSeed: Math.random() * 100, uAspect: E.aspect }, A);
      st.fresh = false;
    }
    st.t += dt;
    if (st.t > 1.2) {
      const speed = .1 * (1 + (st.t - 1.2) * .16);
      E.glx.draw(step, { uP: A.tex, uRes: [E.w, E.h], uDt: dt, uSpeed: speed }, B);
      [A, B] = [B, A];
    }
    E.glx.draw(show, { uP: A.tex, uNext: next.tex, uRes: [E.w, E.h] }, dst);
    if (st.t > 24) { stop(); return true; }
    return false;
  }

  return { start, stop, render, get active() { return !!st; } };
}

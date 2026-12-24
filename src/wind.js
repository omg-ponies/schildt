// A wind tunnel. Smoke streamers come in from the left and go around whatever is in the way.
const HEAD = `
uniform float uAspect, uT, uN;
uniform vec3 uOb[12];
float inside;
vec2 vel(vec2 p){
  vec2 v = vec2(.32, 0.);
  inside = 0.;
  for (int i = 0; i < 12; i++) {
    if (float(i) >= uN) break;
    vec3 ob = uOb[i];
    vec2 d = p - ob.xy;
    float r2 = ob.z * ob.z;
    float dd = dot(d, d);
    if (dd < r2 * .85) inside = 1.;
    float d2 = max(dd, r2 * .7);
    v += .32 * r2 * vec2(d.y * d.y - d.x * d.x, -2. * d.x * d.y) / (d2 * d2);
    float wake = exp(-d.y * d.y / (r2 * 1.6)) * exp(-max(d.x, 0.) / (ob.z * 9.)) * smoothstep(ob.z * .8, ob.z * 2.2, d.x);
    v.y += .2 * sin(d.x / ob.z * 1.5 - uT * 7. + float(i) * 2.) * wake;
    v.x -= .13 * wake;
  }
  return v;
}`;

const ADVECT_FS = HEAD + `
uniform sampler2D uD;
uniform float uDt;
void main(){
  vec2 p = vec2(uv.x * uAspect, uv.y);
  vec2 q = p - vel(p) * uDt;
  float d = texture(uD, vec2(q.x / uAspect, q.y)).r * .9988;
  if (q.x < 0.) {
    float row = floor(q.y * 15. + .5);
    float l = abs(fract(q.y * 15. + .5) - .5);
    d = smoothstep(.17, .05, l) * (.72 + .28 * sin(uT * 2.3 + row * 2.1));
  }
  if (inside > .5) d = 0.;
  o = vec4(d, 0., 0., 1.);
}`;

const SHOW_FS = `
uniform sampler2D uD;
uniform float uAspect;
void main(){
  vec2 p = vec2(uv.x * uAspect, uv.y);
  vec3 c = vec3(.06, .065, .075);
  vec2 g = abs(fract(p * 10.) - .5);
  c += .028 * smoothstep(.485, .5, max(g.x, g.y));
  vec2 e = uv - .5;
  c *= 1. - .7 * dot(e, e);
  float d = texture(uD, uv).r;
  c += vec3(.9, .93, .98) * pow(d, 1.15) * .95;
  o = vec4(c, 1.);
}`;

export function createWind(E) {
  const adv = E.glx.program(ADVECT_FS);
  const show = E.glx.program(SHOW_FS);
  const ob = new Float32Array(36);
  let A = null, B = null;

  function resize() {
    E.glx.free(A); E.glx.free(B);
    A = E.glx.target(E.w, E.h);
    B = E.glx.target(E.w, E.h);
  }
  resize();

  function update(dt) {
    const list = E.obstacles || [];
    const n = Math.min(12, list.length);
    for (let i = 0; i < n; i++) { ob[i * 3] = list[i].x; ob[i * 3 + 1] = 1 - list[i].y; ob[i * 3 + 2] = list[i].r; }
    E.glx.draw(adv, { uD: A.tex, uAspect: E.aspect, uDt: dt, uT: E.t, uN: n, uOb: ob }, B);
    [A, B] = [B, A];
  }

  function draw(dst) {
    E.glx.draw(show, { uD: A.tex, uAspect: E.aspect }, dst);
  }

  return { update, draw, resize, wind: .35 };
}

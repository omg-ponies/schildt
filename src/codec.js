// No keyframes. The scene underneath is cut to another one, but the picture never gets
// the new frame: it only gets the new motion, applied to the old image, block by block.
const MOSH_FS = `
uniform sampler2D uCur, uPrev, uF;
uniform vec2 uRes, uPtr, uPv;
uniform float uT, uRate, uBlock, uAspect;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float lum(sampler2D s, vec2 q){ return dot(texture(s, q).rgb, vec3(.299, .587, .114)); }
const vec2 OFF[5] = vec2[5](vec2(0.), vec2(-1., -1.), vec2(1., -1.), vec2(-1., 1.), vec2(1., 1.));
void main(){
  vec2 px = 1. / uRes;
  vec2 blk = floor(uv * uRes / uBlock);
  vec2 bc = (blk + .5) * uBlock * px;
  vec2 num = vec2(0.);
  float den = .002;
  for (int i = 0; i < 5; i++) {
    vec2 q = bc + OFF[i] * uBlock * .3 * px;
    float gx = lum(uCur, q + vec2(px.x * 2., 0.)) - lum(uCur, q - vec2(px.x * 2., 0.));
    float gy = lum(uCur, q + vec2(0., px.y * 2.)) - lum(uCur, q - vec2(0., px.y * 2.));
    float it = lum(uCur, q) - lum(uPrev, q);
    num += it * vec2(gx, gy);
    den += gx * gx + gy * gy;
  }
  vec2 v = clamp(-num / den * 4., -6., 6.);
  float h = hash(blk + 3.);
  float on = step(.55, fract(h * 7. + uT * .011));
  v += vec2(cos(h * 6.283), sin(h * 6.283) - .5) * 1.5 * on;
  vec2 d = (bc - uPtr) * vec2(uAspect, 1.);
  v += uPv * uRes * exp(-dot(d, d) / .012);
  v = floor(v + .5);
  vec3 c = texture(uF, uv - v * px).rgb;
  float fresh = step(hash(blk + vec2(uT * .37, uT * .11)), uRate);
  o = vec4(mix(c, texture(uCur, uv).rgb, fresh), 1.);
}`;

const COPY_FS = `uniform sampler2D uTex; void main(){ o = vec4(texture(uTex, uv).rgb, 1.); }`;

export function createCodec(E) {
  const mosh = E.glx.program(MOSH_FS);
  const copy = E.glx.program(COPY_FS);
  let F = null, G = null, P = null, st = null;
  let lx = 0, ly = 0;

  function start() {
    if (st) return;
    F = E.glx.target(E.w, E.h, { linear: false });
    G = E.glx.target(E.w, E.h, { linear: false });
    P = E.glx.target(E.w, E.h);
    st = { t: 0, n: 0, dur: 11 + Math.random() * 8 };
  }

  function stop() {
    E.glx.free(F); E.glx.free(G); E.glx.free(P);
    F = G = P = null; st = null;
  }

  // returns 'cut' on the frame the scene underneath should be swapped
  function render(src, dst, dt) {
    let out = null;
    if (st.n === 0) {
      E.glx.draw(copy, { uTex: src.tex }, F);
      out = 'cut';
    } else {
      st.t += dt;
      const end = Math.max(0, (st.t - st.dur) / 3.5);
      const pv = [E.pointer.idle < .1 ? E.pointer.x - lx : 0, E.pointer.idle < .1 ? E.pointer.y - ly : 0];
      E.glx.draw(mosh, {
        uCur: src.tex, uPrev: P.tex, uF: F.tex, uRes: [E.w, E.h], uPtr: [E.pointer.x, E.pointer.y], uPv: pv,
        uT: st.n, uRate: .0015 + end * end * .5, uBlock: E.w > 600 ? 16 : 12, uAspect: E.aspect,
      }, G);
      [F, G] = [G, F];
      if (end >= 1) { E.glx.draw(copy, { uTex: src.tex }, dst); stop(); return null; }
    }
    lx = E.pointer.x; ly = E.pointer.y;
    E.glx.draw(copy, { uTex: src.tex }, P);
    E.glx.draw(copy, { uTex: F.tex }, dst);
    st.n++;
    return out;
  }

  return { start, stop, render, get active() { return !!st; } };
}

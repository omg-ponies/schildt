// The picture divides. Then the halves divide. Every copy is still live.
const SPLIT_FS = `
uniform sampler2D uSrc;
uniform float uL, uAspect;
void main(){
  vec2 l = uv;
  vec2 size = vec2(uAspect, 1.);
  float dark = 0.;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi >= uL) break;
    float k = clamp(uL - fi, 0., 1.);
    k = k * k * (3. - 2. * k);
    bool ax = (i % 2 == 0);
    float u = ax ? l.x : l.y;
    float w0 = ax ? l.y : l.x;
    // the pinch starts at the edges and reaches the middle last
    float kl = clamp(k * 1.7 - .7 * (1. - abs(w0 - .5) * 2.), 0., 1.);
    float sz = ax ? size.x : size.y;
    dark = max(dark, (1. - smoothstep(.0015, .0045, abs(u - .5) * sz)) * min(1., kl * 5.));
    float c = .5 + (u < .5 ? -.25 : .25) * kl;
    float w = 1. - .5 * kl;
    u = (u - c) / w + .5;
    if (ax) { l.x = u; size.x *= w; } else { l.y = u; size.y *= w; }
  }
  o = vec4(texture(uSrc, l).rgb * (1. - .85 * dark), 1.);
}`;

export function createMitosis(E) {
  const prog = E.glx.program(SPLIT_FS);
  let st = null;

  function start() {
    if (!st) st = { t: 0, n: Math.random() < .5 ? 4 : 6, hold: 4 + Math.random() * 5 };
  }

  function render(src, dst, dt) {
    st.t += dt;
    const STEP = 1.5, up = st.n * STEP;
    let L;
    if (st.t < up) {
      const i = Math.floor(st.t / STEP);
      L = i + Math.max(0, Math.min(1, (st.t - i * STEP - .45) / 1.05));
    } else if (st.t < up + st.hold) L = st.n;
    else L = st.n - (st.t - up - st.hold) * 3.5;
    E.glx.draw(prog, { uSrc: src.tex, uL: Math.max(0, L), uAspect: E.aspect }, dst);
    if (L <= 0 && st.t > up) st = null;
  }

  return { start, render, get active() { return !!st; } };
}

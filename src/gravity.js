// The picture turns out to be subject to gravity. It falls in pieces, lies in a heap
// in front of the transparency checkerboard, and is later put back.
const FALL_FS = `
uniform sampler2D uSrc;
uniform float uT, uBack, uAspect, uX0, uSeed;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main(){
  const float ROWS = 9.;
  const float g = 3.4;
  float COLS = floor(uAspect * ROWS * .75 + .5);
  float col = floor(uv.x * COLS);
  float dc = abs((col + .5) / COLS - uX0) * 1.3 + hash(vec2(col, uSeed)) * .35;
  float s = .2 + .13 * hash(vec2(col, uSeed + 7.));
  float h = 1. / ROWS;
  vec2 ck = floor(vec2(uv.x * uAspect, uv.y) * 24.);
  vec3 c = mix(vec3(.8), vec3(.96), mod(ck.x + ck.y, 2.));
  float det = clamp((uT - dc) * 2., 0., 1.) * (1. - uBack);
  float fx = fract(uv.x * COLS);
  for (int i = 0; i < 9; i++) {
    float r = float(i);
    float y0 = r * h, bf = y0 * s;
    float tr = dc + r * .045;
    float tau = max(uT - tr, 0.);
    float b = y0 - .5 * g * tau * tau;
    float hh = h;
    if (b <= bf) {
      float e = max(uT - tr - sqrt(2. * (y0 - bf) / g), 0.);
      b = bf;
      hh = h * (s + (1. - s) * exp(-e * 9.) * (.6 + .4 * cos(e * 22.)));
    }
    b = mix(b, y0, uBack);
    hh = mix(hh, h, uBack);
    float f = (uv.y - b) / hh;
    if (f >= 0. && f < 1.) {
      c = texture(uSrc, vec2(uv.x, y0 + f * h)).rgb;
      float edge = min(min(fx, 1. - fx), min(f, 1. - f));
      c *= 1. - det * .4 * (1. - smoothstep(0., .07, edge));
    }
  }
  o = vec4(c, 1.);
}`;

export function createGravity(E) {
  const prog = E.glx.program(FALL_FS);
  let st = null;

  function start() {
    if (!st) st = { t: 0, x0: .1 + Math.random() * .8, seed: Math.random() * 50, hold: 7.5 + Math.random() * 5 };
  }

  function render(src, dst, dt) {
    st.t += dt;
    const k = Math.max(0, Math.min(1, (st.t - st.hold) / 1.1));
    const back = 1 - Math.pow(1 - k, 3);
    E.glx.draw(prog, { uSrc: src.tex, uT: st.t, uBack: back, uAspect: E.aspect, uX0: st.x0, uSeed: st.seed }, dst);
    if (k >= 1) st = null;
  }

  return { start, render, get active() { return !!st; } };
}

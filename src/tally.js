// The page, filmed by a cheap camera pointed at a monitor that is showing the page.
const TALLY_FS = `
uniform sampler2D uLive, uPrev;
uniform float uT, uK, uAspect, uGain, uRows;
void main(){
  vec2 c = uv - .5;
  c.x *= uAspect;
  float a = (.03 * sin(uT * .31) + .022) * uK;
  float sc = 1. - .17 * uK;
  c -= vec2(.014 * sin(uT * .23), .01 * cos(uT * .19) + .012) * uK;
  float cs = cos(a), sn = sin(a);
  vec2 q = mat2(cs, -sn, sn, cs) * c / sc;
  q.x /= uAspect;
  q += .5;
  vec3 col;
  vec2 e = max(abs(q - .5) - .5, 0.) * vec2(uAspect, 1.);
  float out_ = length(e);
  if (out_ <= 0.) {
    col = mix(texture(uLive, q).rgb, texture(uPrev, q).rgb, .47 * uK);
    col *= 1. - .07 * uK * (.5 + .5 * sin(q.y * uRows * 3.1416));
  } else {
    col = out_ < .022 ? vec3(.035, .035, .04) : vec3(.085, .075, .07) * (1.15 - uv.y * .6);
    vec2 lamp = (q - vec2(.965, -.02)) * vec2(uAspect, 1.);
    col += vec3(1., .12, .08) * smoothstep(.007, .004, length(lamp)) * (.55 + .45 * step(.5, fract(uT * .7)));
  }
  col *= mix(1., uGain, uK);
  float lum = dot(col, vec3(.3, .6, .1));
  float burn = max(texture(uPrev, uv).a - .0022, smoothstep(.9, 1.2, lum) * .85 * uK);
  col = mix(col, vec3(lum) * vec3(.62, 1., .7), burn * .55);
  vec2 v = uv - .5;
  col *= 1. - .5 * uK * dot(v, v);
  o = vec4(min(col, 1.), burn);
}`;

const OUT_FS = `uniform sampler2D uTex; void main(){ o = vec4(texture(uTex, uv).rgb, 1.); }`;

export function createTally(E) {
  const prog = E.glx.program(TALLY_FS);
  const out = E.glx.program(OUT_FS);
  let A = null, B = null, st = null;

  function start() {
    if (st) return;
    A = E.glx.target(E.w, E.h); B = E.glx.target(E.w, E.h);
    E.glx.clear(A, 0, 0, 0, 0); E.glx.clear(B, 0, 0, 0, 0);
    st = { t: 0, dur: 13 + Math.random() * 7 };
  }

  function stop() { E.glx.free(A); E.glx.free(B); A = B = null; st = null; }

  function render(src, dst, dt) {
    st.t += dt;
    const s = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
    const k = s(st.t / 2.5) * (1 - s((st.t - st.dur) / 2));
    const gain = 1.05 + .3 * Math.sin(st.t * 1.7) + .2 * Math.sin(st.t * 4.1 + 1);
    E.glx.draw(prog, { uLive: src.tex, uPrev: A.tex, uT: st.t, uK: k, uAspect: E.aspect, uGain: gain, uRows: E.h }, B);
    [A, B] = [B, A];
    E.glx.draw(out, { uTex: A.tex }, dst);
    if (st.t > st.dur + 2) stop();
  }

  return { start, stop, render, get active() { return !!st; } };
}

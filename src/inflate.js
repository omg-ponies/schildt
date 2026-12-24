// Something behind the picture is being inflated, in puffs.
const BULGE_FS = `
uniform sampler2D uSrc;
uniform float uAspect, uA, uR;
uniform vec2 uC, uP;
float H(vec2 p){
  float d = length(p - uC) / uR;
  float dome = mix(sqrt(max(0., 1. - d * d)), smoothstep(1., 0., d), .4);
  vec2 q = p - uP;
  float dent = exp(-dot(q, q) / (uR * uR * .05)) * .5 * smoothstep(1., .6, length(uP - uC) / uR);
  return uA * max(0., dome - dent);
}
void main(){
  vec2 p = vec2(uv.x * uAspect, uv.y);
  const float e = .004;
  float h = H(p);
  vec2 g = vec2(H(p + vec2(e, 0.)) - H(p - vec2(e, 0.)), H(p + vec2(0., e)) - H(p - vec2(0., e))) / (2. * e);
  g *= min(1., 2.5 / max(length(g), 1e-4));
  vec2 q = p + g * .06;
  vec3 c = texture(uSrc, vec2(q.x / uAspect, q.y)).rgb;
  vec3 n = normalize(vec3(-g, 1.));
  vec3 L = normalize(vec3(-.45, .6, .65));
  float m = smoothstep(0., .015, h);
  c *= mix(1., .62 + .6 * dot(n, L), m);
  c += pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 50.) * .5 * m;
  float d = length(p - uC - vec2(.03, -.04) * min(1., uA * 5.)) / uR;
  c *= 1. - .3 * smoothstep(1.3, .95, d) * (1. - m) * min(1., uA * 8.);
  o = vec4(c, 1.);
}`;

export function createInflate(E) {
  const prog = E.glx.program(BULGE_FS);
  let st = null;

  function start() {
    if (st) return;
    st = {
      t: 0, cx: E.aspect * (.25 + Math.random() * .5), cy: .32 + Math.random() * .36,
      A: 0, v: 0, target: 0, max: .2 + Math.random() * .12, R: .2 + Math.random() * .14,
      puff: 1, hold: 4 + Math.random() * 6, down: false,
    };
  }

  function update(dt) {
    if (!st) return;
    st.t += dt;
    const px = E.pointer.x * E.aspect, py = E.pointer.y;
    if (!st.down) {
      st.puff -= dt;
      if (st.puff <= 0 && st.target < st.max) { st.target = Math.min(st.max, st.target + st.max / 7); st.puff = 1.1 + Math.random() * 1.3; }
      if (st.target >= st.max) { st.hold -= dt; if (st.hold <= 0) st.down = true; }
      // a poke lets the air out
      if (E.pointer.down && st.A > st.max * .3 && Math.hypot(px - st.cx, py - st.cy) < st.R * .8) st.down = true;
      st.v += ((st.target - st.A) * 90 - st.v * 7) * dt;
      st.A += st.v * dt;
    } else {
      const k = st.A / st.max;
      st.A *= Math.exp(-dt * 3.2);
      st.cx += Math.sin(st.t * 23) * .5 * k * dt;
      st.cy += Math.cos(st.t * 17) * .5 * k * dt;
      if (st.A < .003) st = null;
    }
  }

  function render(src, dst) {
    const k = Math.max(0, st.A / st.max);
    E.glx.draw(prog, {
      uSrc: src.tex, uAspect: E.aspect, uA: Math.max(0, st.A), uR: st.R * (.45 + .55 * Math.pow(Math.min(1.3, k), .6)),
      uC: [st.cx, st.cy], uP: [E.pointer.x * E.aspect, E.pointer.y],
    }, dst);
  }

  return { start, update, render, get active() { return !!st; } };
}

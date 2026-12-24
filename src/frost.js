// A cold window pane. Ice ferns grow wherever nothing has moved. Movement is heat.
const STILL_FS = `
uniform sampler2D uS;
uniform float uDt, uAspect, uN;
uniform vec3 uHeat[10];
void main(){
  vec4 s = texture(uS, uv);
  vec2 p = vec2(uv.x * uAspect, uv.y);
  float heat = 0.;
  for (int i = 0; i < 10; i++) {
    if (float(i) >= uN) break;
    vec2 d = p - uHeat[i].xy;
    heat += uHeat[i].z * exp(-dot(d, d) / .0038);
  }
  float cold = min(1., s.r + uDt / 24.);
  float melt = min(cold, heat * uDt * 9.);
  cold -= melt;
  float wet = max(s.g * exp(-uDt / 5.), step(.004, melt) * smoothstep(0., .08, s.r) * min(1., heat));
  o = vec4(cold, wet, 0., 1.);
}`;

const FROST_FS = `
uniform sampler2D uS;
uniform float uAspect, uT, uArms, uAA;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
// distance to the nearest line of a fern around the origin, and how far along the fern that point is
float fern(vec2 d, float rot, float R, out float path){
  float sect = 6.2832 / uArms;
  float a = mod(atan(d.y, d.x) - rot + sect * .5, sect) - sect * .5;
  float r = length(d);
  vec2 q = vec2(cos(a), abs(sin(a))) * r;
  float dist = length(q - vec2(min(q.x, R), 0.));
  path = min(q.x, R);
  const vec2 bd = vec2(.5, .866);
  float sp = R * .115;
  float ri = clamp(floor((q.x - q.y * .57735) / sp + .5), 1., 8.) * sp;
  vec2 b = q - vec2(ri, 0.);
  float blen = min(ri, R - ri) * .8;
  float al = clamp(dot(b, bd), 0., blen);
  float d1 = length(b - bd * al);
  if (d1 < dist) { dist = d1; path = ri + al; }
  vec2 c = vec2(dot(b, bd), abs(dot(b, vec2(-bd.y, bd.x))));
  float sp2 = blen * .24 + 1e-4;
  float rj = clamp(floor((c.x - c.y * .57735) / sp2 + .5), 1., 3.) * sp2;
  vec2 e = c - vec2(rj, 0.);
  float al2 = clamp(dot(e, bd), 0., max(0., min(rj, blen - rj)) * .75);
  float d2 = length(e - bd * al2);
  if (rj < blen && d2 < dist) { dist = d2; path = ri + rj + al2; }
  return dist;
}
vec3 night(vec2 p){
  vec3 c = mix(vec3(.015, .02, .045), vec3(.05, .07, .14), smoothstep(0., 1., p.y));
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 q = vec2(hash(vec2(fi, 1.)) * uAspect, .12 + hash(vec2(fi, 2.)) * .6);
    q.x += sin(uT * .05 + fi) * .02;
    float r = .035 + .05 * hash(vec2(fi, 3.));
    vec3 tint = mix(vec3(1., .72, .35), vec3(.5, .7, 1.), step(.6, hash(vec2(fi, 4.))));
    c += tint * smoothstep(r, r * .7, length(p - q)) * (.1 + .12 * hash(vec2(fi, 5.)));
  }
  return c;
}
void main(){
  vec2 p = vec2(uv.x * uAspect, uv.y);
  vec4 s = texture(uS, uv);
  float cold = s.r, wet = s.g;
  const float C = .34, R = .25;
  vec2 cell = floor(p / C);
  float ice = 0., halo = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = cell + vec2(float(i), float(j));
    vec2 seed = (g + .2 + .6 * vec2(hash(g), hash(g + 7.))) * C;
    float path;
    float d = fern(p - seed, hash(g + 3.) * 6.28, R * (.75 + .5 * hash(g + 5.)), path);
    float gate = smoothstep(0., .03, cold * R * 2.3 - path);
    float w = .0007 + .0021 * max(0., 1. - path / (R * 1.9));
    ice = max(ice, smoothstep(w + uAA, w, d) * gate);
    halo = max(halo, exp(-d * 85.) * gate);
  }
  float grain = noise(p * 190.) * .6 + noise(p * 60.) * .4;
  float fog = smoothstep(.15, 1., cold) * (.25 + .3 * grain);
  vec3 c = night(p + (grain - .5) * .02 * fog);
  c = mix(c, vec3(.5, .6, .72), fog * .55);
  c += vec3(.78, .9, 1.) * (ice * .85 + halo * .22);
  c += vec3(1.) * ice * step(.985, hash(floor(p * 300.) + floor(uT * 3.))) * .5;
  // the melted track: clear glass with beads of water
  float bead = smoothstep(.62, .7, noise(p * vec2(70., 34.) + vec2(0., uT * .25))) * wet;
  vec3 clear = night(p + bead * .012) * 1.25 + vec3(.9, .95, 1.) * bead * .16;
  c = mix(c, clear, smoothstep(.05, .5, wet) * (1. - ice * .5));
  o = vec4(c, 1.);
}`;

export function createFrost(E) {
  const still = E.glx.program(STILL_FS);
  const show = E.glx.program(FROST_FS);
  const heat = new Float32Array(30);
  const arms = new Date().getDay() === 3 ? 7 : 6;
  let A = null, B = null, last = null;

  function resize() {
    E.glx.free(A); E.glx.free(B);
    const w = Math.ceil(E.w / 2), h = Math.ceil(E.h / 2);
    A = E.glx.target(w, h, { float: true });
    B = E.glx.target(w, h, { float: true });
  }
  resize();

  function update(dt) {
    let n = 0;
    const add = (x, y, k) => { if (n < 10) { heat[n * 3] = x; heat[n * 3 + 1] = 1 - y; heat[n * 3 + 2] = k; n++; } };
    const ob = E.obstacles || [];
    if (ob.length) {
      const p = ob[0];
      const sp = last && dt > 0 ? Math.hypot(p.x - last.x, p.y - last.y) / dt : 0;
      if (sp > .02) add(p.x, p.y, Math.min(1, .3 + sp * 2));
      last = { x: p.x, y: p.y };
    }
    for (let i = 1; i < ob.length; i++) {
      const b = ob[i];
      const sp = Math.hypot(b.vx || 0, b.vy || 0);
      if (sp > .1) add(b.x, b.y, Math.min(1, sp * 1.5));
    }
    E.glx.draw(still, { uS: A.tex, uDt: dt, uAspect: E.aspect, uN: n, uHeat: heat }, B);
    [A, B] = [B, A];
  }

  function draw(dst) {
    E.glx.draw(show, { uS: A.tex, uAspect: E.aspect, uT: E.t, uArms: arms, uAA: 1.1 / E.h }, dst);
  }

  return { update, draw, resize, still: true };
}

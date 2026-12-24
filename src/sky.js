const SKY_FS = `
uniform float uT, uAspect, uShake, uLand;
uniform vec4 uCloud;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p){
  float a = .5, s = 0.;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(17., 9.); a *= .5; }
  return s;
}
float blob(vec2 q){
  float f = -1.;
  f = max(f, 1. - length(q - vec2(-.115, -.005)) / .075);
  f = max(f, 1. - length(q - vec2(-.045, .035)) / .095);
  f = max(f, 1. - length(q - vec2(.045, .025)) / .09);
  f = max(f, 1. - length(q - vec2(.12, -.008)) / .068);
  f = max(f, 1. - length((q - vec2(0., -.02)) / vec2(1.9, 1.)) / .07);
  f -= smoothstep(-.035, -.08, q.y);
  return f;
}
void main(){
  vec2 p = vec2(uv.x * uAspect, uv.y + uShake);
  const float hz = .16;
  vec2 sunP = vec2(uAspect * .74, .84);
  vec2 sunD = normalize(sunP - p + vec2(0., .2));
  float y = max(p.y - hz, 0.) / (1. - hz);
  vec3 sky = mix(vec3(.88, .86, .79), vec3(.21, .41, .72), pow(y, .72));
  float sd = length(p - sunP);
  sky += vec3(1., .86, .62) * (.3 * exp(-sd * sd * 9.) + .3 * exp(-sd * 38.));
  vec3 col;
  if (p.y > hz) {
    float d = (p.y - hz) + .07;
    vec2 cp = vec2((p.x - uAspect * .5) / d, 1. / d) * .5;
    cp += vec2(uT * .03, uT * .008);
    float n = fbm(cp);
    float n2 = fbm(cp + sunD * .16);
    float den = smoothstep(.47, .7, n) * smoothstep(0., .14, p.y - hz);
    float lit = clamp(.55 + (n - n2) * 3.4, 0., 1.);
    vec3 cc = mix(vec3(.5, .57, .72), vec3(1., .98, .94), lit);
    col = mix(sky, cc, den * .96);
  } else {
    float g = (hz - p.y) / hz;
    col = mix(vec3(.66, .69, .6), vec3(.37, .43, .31), pow(g, .8));
    col *= .93 + .07 * noise(vec2(p.x * 26. / (g + .25), g * 34.));
    float cl = fbm(vec2(p.x * 1.2 / (g + .3) + uT * .03, g * 3.));
    col *= .86 + .14 * smoothstep(.35, .6, cl);
  }
  float sh = exp(-pow((p.x - uCloud.x) / (.17 * uCloud.z), 2.)) * exp(-pow((p.y - .012) / .03, 2.)) * uLand;
  col *= 1. - .42 * sh;

  vec2 q = (p - uCloud.xy) / uCloud.zw;
  float f = blob(q);
  float nz = fbm(q * 9. + 3.);
  float dn = smoothstep(0., .3, f + (nz - .5) * .5);
  if (dn > 0.) {
    float f2 = blob(q + sunD * .04);
    float lit = clamp(.62 + (f - f2) * 1.5 + q.y * 2.2 + (nz - .5) * .35, 0., 1.);
    vec3 cc = mix(vec3(.5, .57, .72), vec3(1., .98, .94), lit);
    col = mix(col, cc, dn * .97);
  }
  o = vec4(col, 1.);
}`;

export function createSky(E, opts = {}) {
  const prog = E.glx.program(SKY_FS);
  const BASE = .078;
  const c = { shake: 9 };

  function fresh(enter) {
    c.tx = E.aspect * (.22 + Math.random() * .56);
    c.x = enter ? -.3 : c.tx;
    c.y = .58 + Math.random() * .2; c.vy = 0; c.state = 0; c.s = 0; c.sv = 0; c.k = 1; c.on = 0;
    c.dropAt = 14 + Math.random() * 30; c.rest = 16 + Math.random() * 30;
  }
  fresh(false);
  if (opts.drop) c.dropAt = 2;

  function update(dt) {
    c.on += dt;
    c.shake += dt;
    if (c.state === 0) {
      const there = c.x >= c.tx - .01;
      c.x += (there ? .004 : .09) * dt;
      if (there && c.on > c.dropAt) c.state = 1;
    } else if (c.state === 1) {
      c.vy -= 3.4 * dt;
      c.y += c.vy * dt;
      if (c.y - BASE <= 0) {
        const imp = -c.vy;
        c.y = BASE; c.vy = 0; c.state = 2; c.sv = imp * 1.5; c.shake = 0;
        E.thud(c.x, imp * .55);
      }
    } else {
      c.sv += (-c.s * 170 - c.sv * 8) * dt;
      c.s += c.sv * dt;
      c.s = Math.max(-.25, Math.min(.5, c.s));
      if (c.state === 2) { c.rest -= dt; if (c.rest < 0) c.state = 3; }
      else { c.k -= dt / 5; if (c.k <= .02) fresh(true); }
    }
  }

  function draw(dst) {
    const k = Math.max(.02, c.k);
    const sx = (1 + c.s * .8) * k, sy = (1 - c.s) * k;
    const y = c.state >= 2 ? BASE * sy : c.y;
    const shake = c.shake < 1 ? .012 * Math.exp(-c.shake * 8) * Math.sin(c.shake * 42) : 0;
    const land = c.state >= 2 ? k : c.state === 1 ? Math.max(0, 1 - (c.y - BASE) * 2.2) : 0;
    E.glx.draw(prog, {
      uT: E.t + 40, uAspect: E.aspect, uShake: shake, uLand: land, uCloud: [c.x, y, sx, sy],
    }, dst);
  }

  return { update, draw, resize() {} };
}

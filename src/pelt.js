const COMB_FS = `
uniform sampler2D uPrev;
uniform vec4 uS[8];
uniform float uN, uDecay, uAspect, uR;
void main(){
  vec2 c = texture(uPrev, uv).xy * 2. - 1.;
  c *= uDecay;
  vec2 p = vec2(uv.x * uAspect, uv.y);
  for (int i = 0; i < 8; i++) {
    if (float(i) >= uN) break;
    vec2 d = p - vec2(uS[i].x * uAspect, uS[i].y);
    float w = exp(-dot(d, d) / (uR * uR));
    c = mix(c, uS[i].zw, w * 0.85 * min(1., length(uS[i].zw) * 1.6));
  }
  o = vec4(c * .5 + .5, 0., 1.);
}`;

const FUR_FS = `
uniform sampler2D uComb;
uniform float uT, uAspect, uDens, uBreath;
uniform vec4 uEye;
uniform vec2 uLook;

vec2 hash22(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  float a = hash22(i).x, b = hash22(i + vec2(1., 0.)).x;
  float c = hash22(i + vec2(0., 1.)).x, d = hash22(i + vec2(1., 1.)).x;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
void main(){
  vec2 p = vec2(uv.x * uAspect, uv.y);
  float br = .5 + .5 * sin(uT * (.75 + .5 * uBreath));
  vec2 c0 = vec2(uAspect * .5, -.7);
  p = c0 + (p - c0) * (1. - (.012 + .02 * uBreath) * br);

  vec2 cb = texture(uComb, uv).xy * 2. - 1.;
  float cm = min(length(cb), 1.);
  float a = -2. + .7 * sin(p.x * 1.1 + .6 * sin(p.y * 1.9)) + .5 * sin(p.y * 1.6 + p.x * .4 + 1.7);
  vec2 g = vec2(cos(a), sin(a));
  vec2 dir = normalize(mix(g, cb / max(cm, 1e-3), smoothstep(.02, .3, cm)) + 1e-4);
  float lean = .5 + .45 * cm;

  vec2 e = (p - uEye.xy) / uEye.w;
  float lid = uEye.z * .55 * (1. - e.x * e.x);
  float inEye = (abs(e.x) < 1. && uEye.z > .001) ? smoothstep(0., .05, lid - abs(e.y)) : 0.;
  lean = min(lean + .35 * exp(-dot(e, e) * 1.5) * step(.001, uEye.z), .97);

  float patchy = smoothstep(.45, .62, noise(p * 1.3 + 7.));
  vec3 tip = mix(vec3(.80, .55, .27), vec3(.94, .86, .70), patchy);
  vec3 root = tip * vec3(.26, .19, .15);
  vec3 col = root * .45;
  float hgt = 0.;
  const float N = 14.;
  for (float i = 0.; i < N; i++) {
    float h = (i + .5) / N;
    vec2 sway = vec2(sin(uT * .6 + p.y * 4. + p.x * 2.), cos(uT * .5 + p.x * 3.)) * .22 * h * h;
    vec2 q = p * uDens - dir * lean * 9. * h * h + sway;
    vec2 id = floor(q), f = fract(q) - .5;
    vec2 r = hash22(id);
    float len = .4 + .6 * r.x;
    float rad = .5 * (1. - .7 * h);
    float d = length(f - (r - .5) * .4);
    if (h < len && d < rad) {
      col = mix(root, tip * (.75 + .5 * r.y), h / len * .85 + .15 * h);
      hgt = h;
    }
  }
  vec3 T = normalize(vec3(dir * lean, 1.2 - lean));
  vec3 Ld = normalize(vec3(-.6, .5, .55));
  float tl = dot(T, Ld);
  float sn = sqrt(max(0., 1. - tl * tl));
  col *= .4 + .8 * sn;
  col += vec3(1., .9, .75) * pow(sn, 24.) * .2 * hgt;
  col *= .82 + .32 * noise(p * .8 + uT * .02);
  col *= .93 + .09 * br;

  if (uEye.z > .001 && abs(e.x) < 1.) {
    float rim = smoothstep(.14, 0., abs(abs(e.y) - lid));
    col *= 1. - .6 * rim;
  }
  if (inEye > 0.) {
    vec2 ic = e - uLook * vec2(.38, .12);
    float rI = length(ic);
    vec3 ec = vec3(.05, .035, .03);
    ec = mix(ec, vec3(.24, .13, .06), smoothstep(.5, .2, rI) * .7);
    ec = mix(ec, vec3(.008), smoothstep(.22, .18, rI));
    ec += vec3(.95) * smoothstep(.07, .03, length(e - vec2(-.25, .13) - uLook * .05));
    ec *= .45 + .55 * smoothstep(0., .22, lid - abs(e.y));
    col = mix(col, ec, inEye);
  }
  o = vec4(col, 1.);
}`;

export function createPelt(E, opts = {}) {
  const comb = E.glx.program(COMB_FS);
  const fur = E.glx.program(FUR_FS);
  let A = null, B = null;
  const S = new Float32Array(32);
  let stroked = 0, sinceStroke = 99, purr = 0;
  const eye = { x: 0, y: 0, open: 0, state: 0, t: 0, size: .3, next: opts.eye ? 2 : -1 };

  function resize() {
    E.glx.free(A); E.glx.free(B);
    const w = Math.max(64, Math.round(E.w / 3)), h = Math.max(36, Math.round(E.h / 3));
    A = E.glx.target(w, h, { float: true });
    B = E.glx.target(w, h, { float: true });
    E.glx.clear(A, .5, .5, 0, 1);
    E.glx.clear(B, .5, .5, 0, 1);
  }

  function update(dt) {
    const sp = E.splats;
    const n = Math.min(sp.length, 8);
    let energy = 0;
    for (let i = 0; i < n; i++) {
      const s = sp[i];
      S[i * 4] = s.x; S[i * 4 + 1] = s.y; S[i * 4 + 2] = s.vx; S[i * 4 + 3] = s.vy;
      energy += Math.hypot(s.vx, s.vy);
    }
    sp.length = 0;
    if (energy > .2) { stroked += energy * dt; sinceStroke = 0; } else sinceStroke += dt;
    purr += ((sinceStroke < 1.5 ? Math.min(stroked * .5, 1) : 0) - purr) * Math.min(1, dt * .6);
    if (sinceStroke > 6) stroked = Math.max(0, stroked - dt * .2);

    E.glx.draw(comb, {
      uPrev: A.tex, uS: S, uN: n, uAspect: E.aspect, uR: .075,
      uDecay: A.float ? Math.exp(-dt / 45) : 1,
    }, B);
    [A, B] = [B, A];

    if (eye.state === 0) {
      if (eye.next < 0 && stroked > 1.2 && sinceStroke > 9) eye.next = E.t + 2 + Math.random() * 8;
      if (eye.next > 0 && E.t > eye.next) {
        eye.state = 1; eye.t = 0; eye.next = -1; stroked = 0;
        eye.size = .16 + Math.random() * .2;
        const px = E.pointer.x, py = E.pointer.y;
        let ex, ey, k = 0;
        do {
          ex = .15 + Math.random() * .7; ey = .2 + Math.random() * .6;
        } while (Math.hypot((ex - px) * E.aspect, ey - py) < .3 && ++k < 20);
        eye.x = ex * E.aspect; eye.y = ey;
      }
    } else {
      eye.t += dt;
      const hold = 4.5;
      if (eye.state === 1) { eye.open = Math.min(1, eye.t / .9); if (eye.t > hold) { eye.state = 2; eye.t = 0; } }
      else { eye.open = Math.max(0, 1 - eye.t / .25); if (eye.open === 0) eye.state = 0; }
    }
  }

  function draw(dst) {
    const s = eye.open * eye.open * (3 - 2 * eye.open);
    let lx = E.pointer.x * E.aspect - eye.x, ly = E.pointer.y - eye.y;
    const l = Math.hypot(lx, ly) || 1;
    const k = Math.min(1, l / .5) / l;
    E.glx.draw(fur, {
      uComb: A.tex, uT: E.t, uAspect: E.aspect, uDens: E.h / 4.2, uBreath: purr,
      uEye: [eye.x, eye.y, s, eye.size], uLook: [lx * k, ly * k],
    }, dst);
  }

  resize();
  return { update, draw, resize };
}

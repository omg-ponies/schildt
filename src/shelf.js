// A forty-kilometre landscape that is five cardboard cut-outs on a shelf. Units are centimetres.
const SHELF_FS = `
uniform vec3 uCam, uF, uR, uU, uBall;
uniform float uAspect, uLight, uLedge, uSeed;
float hash1(float n){ return fract(sin(n) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash1(i), hash1(i + 1.), f); }
float ridge(float x){
  float h = 0., a = .5;
  for (int i = 0; i < 5; i++) { h += a * abs(n1(x) * 2. - 1.); x = x * 2.07 + 3.1; a *= .5; }
  return 1. - h;
}
const float ZS[5] = float[5](9., 12., 16., 20., 24.);
const float HM[5] = float[5](1.2, 2.2, 3.4, 4.6, 5.6);
const float FQ[5] = float[5](.16, .13, .1, .08, .065);
const vec3 PAINT[5] = vec3[5](vec3(.06, .08, .1), vec3(.15, .21, .29), vec3(.29, .38, .51), vec3(.46, .55, .69), vec3(.62, .7, .82));
vec3 sky(vec3 p){
  float g = clamp(p.y / 14., 0., 1.);
  vec3 base = mix(vec3(.98, .84, .66), vec3(.3, .5, .84), pow(g, .6));
  float d = length(p - uBall);
  return base * (.05 + uLight * (.5 + 1.15 / (1. + d * d * .06)));
}
void main(){
  vec2 s = (uv * 2. - 1.) * vec2(uAspect, 1.) * .22;
  vec3 rd = normalize(uF + uR * s.x + uU * s.y), ro = uCam;
  float amb = .1 + .9 * uLight;

  float tb = (30. - ro.z) / rd.z;
  vec3 p = ro + rd * tb;
  vec3 col = (abs(p.x) < 32. && p.y > 0. && p.y < 16.) ? sky(p)
    : vec3(.3, .28, .26) * (.35 + .25 * uLight) * (1. - .25 * smoothstep(0., -14., p.y));

  float t = (27. - ro.z) / rd.z;
  p = ro + rd * t;
  if (t < tb && abs(p.x) < uLedge && p.y > 5.55 && p.y < 6.) { tb = t; }
  if (rd.y < 0. && ro.y > 6.) {
    t = (6. - ro.y) / rd.y; p = ro + rd * t;
    if (t < tb && abs(p.x) < uLedge && p.z > 27. && p.z < 30.) { tb = t; col = vec3(.5, .34, .2) * (.2 + .8 * uLight); }
  }
  vec3 oc = ro - uBall;
  float bq = dot(oc, rd), cq = dot(oc, oc) - .81, hq = bq * bq - cq;
  if (hq > 0.) {
    t = -bq - sqrt(hq);
    if (t > 0. && t < tb) {
      tb = t;
      vec3 n = (ro + rd * t - uBall) / .9;
      col = mix(vec3(.2, .19, .17) * (.5 + .5 * n.y), vec3(1., .96, .82) * (.85 + .25 * dot(n, -rd)), uLight);
    }
  }
  for (int i = 4; i >= 0; i--) {
    t = (ZS[i] - ro.z) / rd.z;
    p = ro + rd * t;
    if (t > tb || abs(p.x) > 32. || p.y < 0.) continue;
    float h = HM[i] * (.3 + .7 * ridge(p.x * FQ[i] + 17. * float(i) + uSeed));
    if (p.y > h) continue;
    tb = t;
    col = mix(PAINT[i], vec3(.72, .78, .86), .22 * (1. - p.y / h) * float(i) / 4.);
    col = mix(col, vec3(.93, .91, .86), smoothstep(.07, .02, h - p.y) * .85);
    col *= amb;
  }
  if (rd.y < 0.) {
    t = -ro.y / rd.y; p = ro + rd * t;
    if (t < tb && abs(p.x) < 32. && p.z > 2. && p.z < 30.) {
      tb = t;
      float grain = sin(p.z * 9. + n1(p.x * .5) * 5.) * .5 + .5;
      float steep = smoothstep(.1, .45, -rd.y);
      col = mix(vec3(.035, .045, .06), vec3(.3, .2, .12) * (.75 + .5 * grain), steep) * (.15 + .85 * uLight);
    }
  }
  t = (2. - ro.z) / rd.z; p = ro + rd * t;
  if (t < tb && abs(p.x) < 32. && p.y < 0. && p.y > -1.2) {
    col = vec3(.5, .36, .22) * (.8 + .2 * n1(p.x * 3.)) * (.2 + .35 * uLight) * (.8 + .2 * smoothstep(-1.2, -1.1, p.y));
  }
  o = vec4(col, 1.);
}`;

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function createShelf(E) {
  const prog = E.glx.program(SHELF_FS);
  const seed = Math.random() * 50;
  const cam = [0, 1.6, -6];
  let F = [0, 0, 1], R = [1, 0, 0], U = [0, 1, 0];
  const ball = { x: (Math.random() - .5) * 8, y: 6.9, vx: 0, vy: 0, state: 'on', timer: 0 };
  let light = 1, lpx = .5;
  const ledge = () => Math.max(13, 7.3 * E.aspect + 2.5);

  function update(dt) {
    const px = E.pointer.x, py = E.pointer.y;
    const tx = (px - .5) * 26, ty = 1.6 + Math.max(0, py - .5) * 16 + Math.min(0, py - .5) * 1.8;
    const k = Math.min(1, dt * 4);
    cam[0] += (tx - cam[0]) * k; cam[1] += (ty - cam[1]) * k;
    F = norm([cam[0] * .25 - cam[0], 3.6 - cam[1], 22 - cam[2]]);
    R = norm(cross([0, 1, 0], F));
    U = cross(F, R);

    const LW = ledge();
    if (ball.state === 'on' || ball.state === 'in') {
      // the pointer nudges it
      const d = [ball.x - cam[0], ball.y - cam[1], 28.4 - cam[2]];
      const z = dot(d, F);
      const sx = dot(d, R) / z / (.22 * E.aspect), sy = dot(d, U) / z / .22;
      const qx = px * 2 - 1, qy = py * 2 - 1;
      if (E.pointer.idle < .1 && Math.hypot((sx - qx) * E.aspect, sy - qy) < .14) {
        ball.vx += ((px - lpx) * 900 + (sx > qx ? 1 : -1) * 14) * dt * 4;
        ball.state = 'on';
      }
      ball.vx = Math.max(-16, Math.min(16, ball.vx)) * Math.exp(-dt * .35);
      ball.x += ball.vx * dt;
      if (Math.abs(ball.x) > LW && ball.state === 'on') { ball.state = 'fall'; ball.vy = 0; }
      if (ball.state === 'in' && Math.abs(ball.x) < LW - 1) ball.state = 'on';
    } else if (ball.state === 'fall') {
      ball.vy -= 60 * dt; ball.y += ball.vy * dt; ball.x += ball.vx * dt;
      if (ball.y < -12) { ball.state = 'gone'; ball.timer = 7 + Math.random() * 10; }
    } else {
      ball.timer -= dt;
      if (ball.timer <= 0) {
        const side = Math.random() < .5 ? -1 : 1;
        const home = (Math.random() - .5) * 10;
        ball.x = side * (LW + .5); ball.y = 6.9; ball.vy = 0;
        ball.vx = (home - ball.x) * .35; ball.state = 'in';
      }
    }
    lpx = px;
    const on = ball.state === 'on' || ball.state === 'in' ? 1 : 0;
    light += (on - light) * Math.min(1, dt * (on ? 1.2 : 3));
  }

  function draw(dst) {
    E.glx.draw(prog, {
      uCam: cam, uF: F, uR: R, uU: U, uBall: [ball.state === 'gone' ? 999 : ball.x, ball.y, 28.4],
      uAspect: E.aspect, uLight: light, uLedge: ledge(), uSeed: seed,
    }, dst);
  }

  return { update, draw, resize() {} };
}

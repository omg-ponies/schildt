// A blank white page. After a while a housefly lands on the inside of the glass, life size.
// It cannot be swatted. Whatever the visitor presses leaves a fingerprint. Units: millimetres.
import { stage, pointer, loop } from '../kit.js';

const FS = `
uniform vec2 uRes, uPos, uPrev, uRefl;
uniform float uMm, uAng, uScale, uVis, uStreak, uWing, uBlack, uT, uDiag;
uniform vec4 uLeg[6];
const vec2 ATT[6]=vec2[6](vec2(1.85,.5),vec2(1.85,-.5),vec2(1.15,.8),vec2(1.15,-.8),vec2(.45,.7),vec2(.45,-.7));
const vec3 LIGHT=vec3(-.28,.42,.86);
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float seg(vec2 p, vec2 a, vec2 b, float ra, float rb){
  vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);
  return length(pa-ba*h)-mix(ra,rb,h);
}
float aa;
float cov(float d){ return smoothstep(aa,-aa,d); }

vec3 fly(vec2 l, vec3 c){
  // its reflection in the glass, a little way off
  vec2 r=l+uRefl;
  float rb=min(min(length((r-vec2(-1.3,0.))/vec2(1.6,1.2)),length((r-vec2(1.05,0.))/vec2(1.3,1.1))),length((r-vec2(2.5,0.))/vec2(.8,1.05)));
  c*=1.-.06*smoothstep(1.3,.7,rb);
  // legs
  float lg=1e3;
  for(int i=0;i<6;i++){
    lg=min(lg,seg(l,ATT[i],uLeg[i].xy,.13,.095));
    lg=min(lg,seg(l,uLeg[i].xy,uLeg[i].zw,.085,.03));
  }
  c=mix(c,vec3(.075,.062,.055),cov(lg));
  // abdomen: opaque in the middle, amber where the backlight comes through the edge
  vec2 qa=l-vec2(-1.3,0.);
  qa.y/=1.-.24*clamp(-qa.x/1.6,-.4,1.);
  vec2 na=qa/vec2(1.62,1.22);
  float ea=length(na), ha=sqrt(max(1.-ea*ea,0.));
  vec3 ab=mix(vec3(.78,.47,.16),vec3(.085,.065,.045),smoothstep(.04,.6,ha));
  ab*=.78+.22*smoothstep(0.,.22,abs(fract(qa.x*1.3+.35)-.5));
  ab=mix(ab,vec3(.05,.04,.035),smoothstep(.24,.06,abs(l.y))*.75);
  ab+=pow(max(dot(normalize(vec3(na,ha+.02)),LIGHT),0.),22.)*.2;
  ab*=.9+.2*h12(floor(l*26.));
  c=mix(c,ab,cov((ea-1.)*1.2));
  // wings: a thin membrane with veins and a trace of oil colour
  for(int k=0;k<2;k++){
    float sd=k==0?1.:-1.;
    float an=.24+uWing;
    vec2 axd=vec2(-cos(an),sin(an)*sd), axn=vec2(sin(an),cos(an)*sd);
    vec2 w=l-vec2(1.15,.7*sd);
    float u=dot(w,axd), v=dot(w,axn);
    float s=clamp(u/5.6,0.,1.), sh=pow(s,1.35);
    float wd=1.14*pow(max(4.*sh*(1.-sh),0.),.55);
    float vv=v-wd*.16;
    float dw=max(abs(vv)-wd,max(-u,u-5.6));
    float m=cov(dw);
    vec3 tint=vec3(.905,.9,.885)+.04*cos(6.2832*(s*1.7+vv*.45)+vec3(0.,2.1,4.2));
    float vein=cov(abs(vv-wd)-.05);
    vein=max(vein,cov(abs(vv-.5*wd)-.028));
    vein=max(vein,cov(abs(vv-.05*wd)-.028));
    vein=max(vein,cov(abs(vv+.42*wd)-.026));
    vein=max(vein,cov(abs(vv+.8*wd)-.024)*step(.3,s));
    vein=max(vein,cov(seg(vec2(u,vv),vec2(3.1,.05*wd),vec2(3.3,.5*wd),.025,.025)));
    vein=max(vein,cov(seg(vec2(u,vv),vec2(3.9,-.42*wd),vec2(3.75,.05*wd),.025,.025)));
    c=mix(c,c*tint,m);
    c=mix(c,c*.5,vein*m*.75);
  }
  // thorax, dusted grey with four dark stripes
  vec2 nt=(l-vec2(1.05,0.))/vec2(1.32,1.12);
  float et=length(nt), ht=sqrt(max(1.-et*et,0.));
  float es=length((l-vec2(-.2,0.))/vec2(.5,.62));
  vec3 th=vec3(.2,.195,.185);
  th=mix(vec3(.05,.047,.045),th,smoothstep(.06,.17,min(abs(abs(l.y)-.25),abs(abs(l.y)-.66))));
  th*=.5+.5*ht;
  th+=pow(max(dot(normalize(vec3(nt,ht+.02)),LIGHT),0.),18.)*.16;
  th*=.88+.24*h12(floor(l*30.)+7.);
  c=mix(c,th,cov(min((et-1.)*1.15,(es-1.)*.5)));
  // head and eyes
  float eh=length((l-vec2(2.48,0.))/vec2(.7,1.));
  vec3 hd=vec3(.085,.08,.075)+vec3(.12)*smoothstep(.2,0.,abs(abs(l.y)-.16))*step(2.6,l.x);
  for(int k=0;k<2;k++){
    float sd=k==0?1.:-1.;
    vec2 ne=(l-vec2(2.5,.6*sd))/vec2(.6,.47);
    float ee=length(ne), he=sqrt(max(1.-ee*ee,0.));
    vec3 ey=mix(vec3(.66,.17,.06),vec3(.24,.045,.03),smoothstep(0.,.55,he));
    ey+=pow(max(dot(normalize(vec3(ne,he+.02)),LIGHT),0.),36.)*.45;
    hd=mix(hd,ey,cov((ee-1.)*.5));
  }
  c=mix(c,hd,cov((eh-1.)*.8));
  c=mix(c,vec3(.07),cov(min(length(l-vec2(3.17,.2)),length(l-vec2(3.17,-.2)))-.09));
  return c;
}

void main(){
  vec2 fc=gl_FragCoord.xy, q=fc/uRes;
  // a backlight is never quite even
  vec3 col=vec3(1.)-vec3(.016,.015,.011)*pow(length((q-.5)*vec2(1.,.92))*1.4,3.2);
  vec2 pm=fc/uMm;
  if(uVis>.5){
    if(uStreak>.5){
      vec2 pa=pm-uPrev, ba=uPos-uPrev; float L=length(ba);
      float h=clamp(dot(pa,ba)/max(L*L,1e-6),0.,1.), d=length(pa-ba*h);
      float e=5.*uScale/(L+5.*uScale);
      float body=smoothstep(1.7*uScale,.4*uScale,d)*e*.92;
      float wing=smoothstep(4.6*uScale,1.*uScale,d)*e*.22;
      col=mix(col,vec3(.09,.075,.06),clamp(body+wing,0.,1.));
    } else {
      vec2 d=pm-uPos;
      if(dot(d,d)<50.*uScale*uScale){
        aa=.38/uMm/uScale;
        float ca=cos(uAng), sa=sin(uAng);
        vec3 acc=vec3(0);
        for(int i=0;i<4;i++){
          vec2 of=(vec2(float(i&1),float(i>>1))-.5)*.5/uMm;
          vec2 e=d+of;
          acc+=fly(vec2(ca*e.x+sa*e.y,-sa*e.x+ca*e.y)/uScale,col);
        }
        col=acc*.25;
      }
    }
  }
  if(uBlack>0.){
    float R=uBlack*uDiag*3.5;
    col*=1.-smoothstep(R,R*.3,length(pm-uPos))*min(1.,uBlack*4.);
  }
  o=vec4(col+(h12(fc+fract(uT)*91.)+h12(fc.yx+fract(uT)*37.)-1.)/255.,1.);
}`;

const REST = [[3.3, 1.9], [3.3, -1.9], [1.0, 3.1], [1.0, -3.1], [-2.3, 2.5], [-2.3, -2.5]];
const ATT = [[1.85, .5], [1.85, -.5], [1.15, .8], [1.15, -.8], [.45, .7], [.45, -.7]];
const GROUP = [0, 1, 1, 0, 0, 1];   // alternating tripods
const R = Math.random;
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise2 = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};

export function mount(host, ctx) {
  const s = stage(host, { scale: 1, maxPx: 3400 });
  if (!s) return null;
  const { glx } = s;
  const prog = glx.program(FS);
  const over = document.createElement('canvas');   // what the visitor leaves on the glass
  over.style.pointerEvents = 'none';
  host.append(over);
  const octx = over.getContext('2d');
  const ac = new AbortController();
  const ptr = pointer(ac.signal);
  const q = ctx.params;
  const cssMm = (ctx.small ? 6.3 : 3.78) * (q.has('mag') ? +q.get('mag') : 1);   // CSS pixels in a millimetre, near enough
  let Wm = 1, Hm = 1, ppm = 1;

  // one pixel of this screen has always been a bit wrong
  let stuck;
  try { stuck = JSON.parse(localStorage.getItem('px1')); } catch (e) {}
  if (!Array.isArray(stuck)) { stuck = [.12 + R() * .76, .12 + R() * .76]; try { localStorage.setItem('px1', JSON.stringify(stuck)); } catch (e) {} }

  const prints = [];
  function stamp(pr) {
    const w = Math.ceil(16 * ppm), h = Math.ceil(21 * ppm);
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const tc = tmp.getContext('2d'), img = tc.createImageData(w, h), d = img.data;
    const c = Math.cos(pr.rot), sn = Math.sin(pr.rot), n1 = pr.seed * 97;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = (x - w / 2) / ppm, Y = (y - h / 2) / ppm, u = c * X + sn * Y, v = -sn * X + c * Y;
      const m0 = 1 - (u / 6.6) ** 2 - (v / 9) ** 2;
      if (m0 <= 0) continue;
      const dx = u - pr.cx, dy = v - pr.cy;
      let ph = Math.hypot(dx, Math.min(dy, 0) * 1.15) + .6 * noise2(u * .35 + n1, v * .35) + .22 * noise2(u * 1.3, v * 1.3 + n1);
      let ridge = .5 + .5 * Math.sin(ph * 13.1);
      ridge = Math.max(0, Math.min(1, (ridge - .25) * 2));
      const blot = Math.max(0, Math.min(1, (noise2(u * .25 + n1 * 2, v * .25) - .28) * 3.2));
      const a = (ridge * .058 + .014) * Math.min(1, m0 * 3) * (.3 + .7 * blot) * pr.press;
      const i = (y * w + x) * 4;
      d[i] = 40 + 45 * Math.sin(u * .9 + n1); d[i + 1] = 28; d[i + 2] = 50 + 45 * Math.cos(v * .7 + n1);
      d[i + 3] = a * 255 + R();
    }
    tc.putImageData(img, 0, 0);
    octx.drawImage(tmp, Math.round(pr.x * ppm - w / 2), Math.round((Hm - pr.y) * ppm - h / 2));
  }
  function relayout() {
    Wm = innerWidth / cssMm; Hm = innerHeight / cssMm; ppm = s.w / Wm;
    over.width = s.w; over.height = s.h;
    octx.fillStyle = 'rgb(40,255,70)';
    octx.fillRect(Math.round(stuck[0] * s.w), Math.round(stuck[1] * s.h), 1, 1);
    prints.forEach(stamp);
  }
  relayout();

  // ---- the fly ----
  const F = { st: 'away', timer: q.has('now') ? .6 : 8.5 + R() * 5, p: [0, 0], prev: [0, 0], a: 0, scale: 1, wing: 0, feet: [], start: [], phase: 0, grp: -1, act: { k: 'idle', t: 1 }, glass: 0, pd: 1e3, fin: 0 };
  if (q.has('nofly') || (!q.has('now') && R() < .001)) F.timer = Infinity;
  let clock = 0, left = false;
  const endAt = q.has('solo') ? Infinity : 50 + R() * 55;
  const toWorld = l => { const c = Math.cos(F.a), sn = Math.sin(F.a); return [F.p[0] + c * l[0] - sn * l[1], F.p[1] + sn * l[0] + c * l[1]]; };
  const toLocal = w => { const c = Math.cos(F.a), sn = Math.sin(F.a), x = w[0] - F.p[0], y = w[1] - F.p[1]; return [c * x + sn * y, -sn * x + c * y]; };
  const idle = (k = 1) => ({ k: 'idle', t: .1 - Math.log(1 - R()) * .8 * k });
  const mm = () => [ptr.x * Wm, ptr.y * Hm];

  function arrive() {
    const pm = mm();
    let L;
    for (let i = 0; i < 30; i++) {
      L = [Wm * (.16 + R() * .68), Hm * (.16 + R() * .68)];
      if (!ptr.seen || Math.hypot(L[0] - pm[0], L[1] - pm[1]) > 45) break;
    }
    const a = R() * 6.283, far = Math.hypot(Wm, Hm) * .75;
    F.fl = { t: 0, from: [L[0] + Math.cos(a) * far, L[1] + Math.sin(a) * far], to: L, dur: .22 + R() * .08 };
    F.p = F.fl.from.slice(); F.prev = F.p.slice(); F.st = 'in';
  }
  function takeoff(threat) {
    let a = threat ? Math.atan2(-threat[1], -threat[0]) + (R() - .5) * 1.8 : R() * 6.283;
    F.fl = { t: 0, from: F.p.slice(), dir: [Math.cos(a), Math.sin(a)] };
    F.st = 'out'; F.prev = F.p.slice();
  }
  function choose() {
    const r = R();
    if (F.glass > 14 && r < .045) return takeoff(null);
    if (r < .46) {
      let to = F.a + (R() - .5) * 2.6 * (R() < .5 ? 1 : .3);
      const m = 11;
      if (F.p[0] < m || F.p[0] > Wm - m || F.p[1] < m || F.p[1] > Hm - m) to = Math.atan2(Hm / 2 - F.p[1], Wm / 2 - F.p[0]) + (R() - .5);
      const walk = { k: 'walk', left: 3 + R() * R() * 34, v: 45 + R() * 50 };
      F.act = Math.abs(angDiff(to, F.a)) > .15 ? { k: 'turn', to, w: 16 + R() * 10, then: walk } : walk;
    } else if (r < .62) F.act = { k: 'turn', to: F.a + (R() - .5) * 4, w: 18 + R() * 8 };
    else if (r < .85) F.act = { k: 'groom', t: 1.2 + R() * 2.8 };
    else if (r < .93) F.act = { k: 'rub', t: 1 + R() * 1.8 };
    else F.act = idle(2);
  }
  function step(dp, da, lead) {
    const moved = Math.hypot(dp[0], dp[1]) + Math.abs(da) * 2.2;
    if (moved < 1e-5) return;
    F.phase += moved / 3;
    const cyc = F.phase % 1, g = cyc < .5 ? 0 : 1, sg = (cyc % .5) * 2, e = sg * sg * (3 - 2 * sg);
    if (g !== F.grp) { F.grp = g; F.start = F.feet.map(f => f.slice()); }
    for (let i = 0; i < 6; i++) {
      if (GROUP[i] !== g) continue;
      const t = toWorld([REST[i][0] + lead, REST[i][1]]), st = F.start[i];
      F.feet[i] = [st[0] + (t[0] - st[0]) * e, st[1] + (t[1] - st[1]) * e];
    }
  }
  function onGlass(dt) {
    F.glass += dt;
    F.wing = Math.max(0, F.wing - dt * 5);
    if (R() < dt * .12) F.wing = .22;
    const pm = mm(), dx = pm[0] - F.p[0], dy = pm[1] - F.p[1], d = Math.hypot(dx, dy);
    if (ptr.seen) {
      const approach = (F.pd - d) / dt, sp = Math.hypot(ptr.dx * Wm, ptr.dy * Hm) / dt;
      F.pd = d;
      if (d < 2.4 || (d < 60 && approach > 170) || (d < 28 && sp > 420)) return takeoff([dx, dy]);
      if (d < 17 && ptr.idle < 1.5 && F.act.k !== 'turn') {
        const to = Math.atan2(dy, dx);
        if (d < 6 && F.act.k === 'watch' && R() < dt * 2.2) {
          F.act = { k: 'turn', to: Math.atan2(-dy, -dx) + (R() - .5) * 1.6, w: 26, then: { k: 'walk', left: 6 + R() * 9, v: 95 } };
        } else if (F.act.k !== 'watch' && F.act.k !== 'walk') {
          const w = { k: 'watch', t: 1.5 + R() * 2 };
          F.act = Math.abs(angDiff(to, F.a)) > .4 ? { k: 'turn', to, w: 22, then: w } : w;
        }
      }
    }
    const A = F.act;
    if (A.k === 'turn') {
      const df = angDiff(A.to, F.a), da = Math.sign(df) * Math.min(Math.abs(df), A.w * dt);
      F.a += da; step([0, 0], da, 0);
      if (Math.abs(df) < .02) F.act = A.then || idle(.5);
    } else if (A.k === 'walk') {
      const v = Math.min(A.v * dt, A.left), dp = [Math.cos(F.a) * v, Math.sin(F.a) * v];
      F.p = [F.p[0] + dp[0], F.p[1] + dp[1]]; A.left -= v; step(dp, 0, 1.3);
      if (A.left <= 0) F.act = idle(.8);
    } else if ((A.t -= dt) < 0) { if (A.k === 'idle') choose(); else F.act = idle(.6); }
  }

  addEventListener('pointerdown', e => {
    const x = e.clientX / cssMm, y = Hm - e.clientY / cssMm;
    // gone before the press lands
    if ((F.st === 'glass') && Math.hypot(x - F.p[0], y - F.p[1]) < 70) takeoff([x - F.p[0], y - F.p[1]]);
    const pr = { x, y, rot: (R() - .5) * 1.1, cx: (R() - .5) * 2.4, cy: .5 + R() * 3, seed: R(), press: .7 + R() * .5 };
    prints.push(pr); if (prints.length > 60) prints.shift();
    stamp(pr);
  }, { signal: ac.signal });

  const stop = loop((t, dt) => {
    ptr.tick(dt);
    if (s.fit()) relayout();
    clock += dt;
    F.prev = F.p.slice();
    let streak = 0;
    if (F.st === 'away') {
      if (clock > endAt) F.timer = Math.min(F.timer, 2);
      if ((F.timer -= dt) < 0) arrive();
    } else if (F.st === 'in') {
      const f = F.fl; f.t += dt;
      const k = Math.min(1, f.t / f.dur), e = 1 - Math.pow(1 - k, 3);
      F.p = [f.from[0] + (f.to[0] - f.from[0]) * e, f.from[1] + (f.to[1] - f.from[1]) * e];
      F.scale = 1 + (1 - e) * 1.2; streak = 1;
      if (k >= 1) {
        F.st = 'glass'; F.scale = 1; F.glass = 0; F.wing = .55; F.pd = 1e3;
        F.a = Math.atan2(f.to[1] - f.from[1], f.to[0] - f.from[0]) + (R() - .5) * 2;
        F.feet = REST.map(r => toWorld([r[0] + (R() - .5) * .5, r[1] + (R() - .5) * .5]));
        F.start = F.feet.map(x => x.slice()); F.act = idle(1.4);
      }
    } else if (F.st === 'glass') {
      onGlass(dt);
      if (clock > endAt && F.glass > 5 && F.st === 'glass') { F.st = 'final'; F.fin = 0; }
    } else if (F.st === 'out') {
      const f = F.fl; f.t += dt;
      const dist = 500 * f.t + 20000 * f.t * f.t;
      F.p = [f.from[0] + f.dir[0] * dist, f.from[1] + f.dir[1] * dist];
      F.scale = 1 + f.t * 5; streak = 1;
      if (f.t > .4 || F.p[0] < -60 || F.p[0] > Wm + 60 || F.p[1] < -60 || F.p[1] > Hm + 60) {
        F.st = 'away'; F.timer = 18 + R() * R() * 42;
      }
    } else if (F.st === 'final') {
      // straight at the viewer
      F.fin += dt; F.scale = 1 + F.fin * 30;
      if (F.fin > .3 && !left) { left = true; ctx.leave(); }
    }

    // legs as the shader wants them: knee and foot, in the fly's own frame
    const legs = new Float32Array(24);
    if (F.st === 'glass' || F.st === 'final') {
      const A = F.act, w = t * 58;
      for (let i = 0; i < 6; i++) {
        let f = toLocal(F.feet[i]);
        if (A.k === 'groom' && i < 2) { const sd = i ? -1 : 1; f = [3.75 + .28 * Math.sin(w) * sd, .13 * sd + .05 * Math.cos(w * .5)]; }
        if (A.k === 'rub' && i > 3) { const sd = i === 5 ? -1 : 1; f = [-2.9 + .7 * Math.sin(w * .6 + i), (.75 + .25 * Math.cos(w * .6 + i)) * sd]; }
        const a = ATT[i], dx = f[0] - a[0], dy = f[1] - a[1], sd = i % 2 ? -1 : 1, b = (i < 2 ? -.22 : i < 4 ? .12 : .26) * sd;
        legs.set([a[0] + dx * .44 - dy * b, a[1] + dy * .44 + dx * b, f[0], f[1]], i * 4);
      }
    }
    const ca = Math.cos(F.a), sa = Math.sin(F.a), rx = .3, ry = -.55;
    glx.draw(prog, {
      uRes: [s.w, s.h], uMm: ppm, uPos: F.p, uPrev: F.prev, uAng: F.a, uScale: F.scale, uT: t, uDiag: Math.hypot(Wm, Hm),
      uVis: F.st === 'away' ? 0 : 1, uStreak: streak, uWing: F.wing + (F.st === 'final' ? Math.min(1.2, F.fin * 12) : 0),
      uRefl: [-(ca * rx + sa * ry), -(-sa * rx + ca * ry)], uBlack: F.st === 'final' ? F.fin / .2 : 0, uLeg: legs,
    });
  });

  return {
    canvas: s.canvas,
    dispose() { stop(); ac.abort(); s.lose(); },
  };
}

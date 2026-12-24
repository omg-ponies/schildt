// Every pixel of the screen is a different colour, and they only ever trade places.
// Left alone they sort themselves into a spectrum. The visitor's movement is heat.
import { createGL } from '../gl.js';
import { pointer, loop } from '../kit.js';

const PCG = `
uint pcg(uvec3 v){
  v=v*1664525u+1013904223u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
  v^=v>>16u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
  return v.x;
}`;

// each texel holds the home coordinate of the pixel living there: x in rg, y in ba
const INIT = `
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);
  o=vec4(float(c.x&255),float(c.x>>8),float(c.y&255),float(c.y>>8))/255.;
}`;

// One pass pairs every texel with a partner d pixels away along one axis. Both members of a
// pair compute the same decision from the same random number, so nothing is lost or copied.
const SWAP = PCG + `
uniform sampler2D uSrc, uHeat;
uniform vec2 uSize;
uniform float uOff, uAxis, uPhase, uSeed, uU0, uL, uRate, uHot;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);
  int d=int(uOff);
  bool hor=uAxis<.5;
  int ca=hor?c.x:c.y, n=hor?int(uSize.x):int(uSize.y);
  bool lower=(((ca+int(uPhase)*d)/d)&1)==0;
  int pa=lower?ca+d:ca-d;
  vec4 me=texelFetch(uSrc,c,0);
  if(pa<0||pa>=n){ o=me; return; }
  ivec2 pc=hor?ivec2(pa,c.y):ivec2(c.x,pa);
  vec4 ot=texelFetch(uSrc,pc,0);
  ivec2 lo=lower?c:pc;
  vec4 tl=lower?me:ot, th=lower?ot:me;
  float hl=hor?dot(tl.rg,vec2(255.,65280.)):dot(tl.ba,vec2(255.,65280.));
  float hh=hor?dot(th.rg,vec2(255.,65280.)):dot(th.ba,vec2(255.,65280.));
  float dE=2.*float(d)*(hh-hl);
  float u=max(uU0,texture(uHeat,(vec2(lo)+.5)/uSize).r);
  float T=exp(u*uL)-1.;
  float p=uHot>.5?.5:1./(1.+exp(clamp(dE/max(T,1e-3),-40.,40.)));
  uvec3 k=uvec3(uvec2(lo),uint(uSeed));
  float r=float(pcg(k))/4294967296., r2=float(pcg(k+uvec3(7u,3u,13u)))/4294967296.;
  o=(r<p&&r2<uRate)?ot:me;
}`;

const HEAT = `
uniform sampler2D uSrc;
uniform vec2 uPx, uA, uB;
uniform float uAmt, uRad, uDecay, uAsp;
void main(){
  float h=texture(uSrc,uv).r*.4+(texture(uSrc,uv+vec2(uPx.x,0.)).r+texture(uSrc,uv-vec2(uPx.x,0.)).r+texture(uSrc,uv+vec2(0.,uPx.y)).r+texture(uSrc,uv-vec2(0.,uPx.y)).r)*.15;
  h=max(h-uDecay,0.);
  vec2 p=uv, a=uA, b=uB; p.x*=uAsp; a.x*=uAsp; b.x*=uAsp;
  vec2 ab=b-a;
  float t=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-8),0.,1.);
  h=max(h,uAmt*smoothstep(uRad,uRad*.25,length(p-a-ab*t)));
  o=vec4(h,0.,0.,1.);
}`;

const SHOW = `
uniform sampler2D uSrc;
uniform vec2 uSize;
void main(){
  vec4 t=texelFetch(uSrc,ivec2(gl_FragCoord.xy),0);
  vec2 q=(vec2(dot(t.rg,vec2(255.,65280.)),dot(t.ba,vec2(255.,65280.)))+.5)/uSize;
  float L=mix(.30,.94,q.y);
  float C=.17*smoothstep(1.02,.72,L)*smoothstep(.08,.5,L);
  float h=q.x*6.2831853+.6;
  float a=C*cos(h), b=C*sin(h);
  float l_=L+.3963377774*a+.2158037573*b, m_=L-.1055613458*a-.0638541728*b, s_=L-.0894841775*a-1.2914855480*b;
  float l=l_*l_*l_, m=m_*m_*m_, s=s_*s_*s_;
  vec3 c=vec3(4.0767416621*l-3.3077115913*m+.2309699292*s, -1.2684380046*l+2.6097574011*m-.3413193965*s, -.0041960863*l-.7034186147*m+1.7076147010*s);
  c=clamp(c,0.,1.);
  c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  o=vec4(c,1.);
}`;

const GAPS = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987];

export function mount(host, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'px';
  host.append(canvas);
  const glx = createGL(canvas);
  if (!glx) return null;
  const pInit = glx.program(INIT), pSwap = glx.program(SWAP), pHeat = glx.program(HEAT), pShow = glx.program(SHOW);
  const ac = new AbortController();
  const ptr = pointer(ac.signal);
  const q = ctx.params;

  let W = 0, H = 0, A, B, hA, hB, u0, calm, seed = 1, left = false;
  let lastX = .5, lastY = .5;
  const cool = q.has('cool') ? +q.get('cool') : 100;   // seconds of stillness from static to spectrum

  function pass(hot) {
    const hor = Math.random() < .5;
    const n = hor ? W : H;
    // gaps that share no common factor, so no comb of unsorted stripes is left behind
    let i = Math.floor(Math.random() * GAPS.length);
    while (GAPS[i] >= n) i--;
    const d = GAPS[i];
    glx.draw(pSwap, {
      uSrc: A.tex, uHeat: hA.tex, uSize: [W, H], uOff: d, uAxis: hor ? 0 : 1, uPhase: Math.random() < .5 ? 0 : 1,
      uSeed: seed = (seed + 1) % 1000000, uU0: u0, uL: Math.log(2000 * Math.max(W, H)) + 2.5, uRate: hot ? 1 : .4, uHot: hot ? 1 : 0,
    }, B);
    [A, B] = [B, A];
  }

  function reset() {
    // one cell per device pixel where that is affordable, otherwise one per 2x2
    const dpr = devicePixelRatio || 1;
    let w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (dpr > 1.5 && (Math.max(w, h) > 2600 || ctx.small)) { w = Math.round(w / 2); h = Math.round(h / 2); }
    w = Math.min(w, 4096); h = Math.min(h, 4096);
    if (w === W && h === H) return;
    for (const t of [A, B, hA, hB]) glx.free(t);
    W = canvas.width = w; H = canvas.height = h;
    A = glx.target(W, H, { linear: false }); B = glx.target(W, H, { linear: false });
    hA = glx.target(W >> 4, H >> 4, { float: true }); hB = glx.target(W >> 4, H >> 4, { float: true });
    glx.clear(hA, 0, 0, 0, 1); glx.clear(hB, 0, 0, 0, 1);
    glx.draw(pInit, {}, A);
    u0 = q.has('u') ? +q.get('u') : 1; calm = 0;
    for (let i = 0; i < 160; i++) pass(true);
  }
  reset();
  addEventListener('resize', reset, { signal: ac.signal });

  const stop = loop((t, dt) => {
    ptr.tick(dt);
    const asp = W / H;
    const speed = ptr.seen ? Math.hypot(ptr.dx * asp, ptr.dy) / dt : 0;
    const moving = speed > .02;
    // restlessness keeps the whole field warm; stillness lets it cool
    u0 = Math.max(0, Math.min(1, u0 - dt / cool + Math.min(speed, 3) * dt * .012));
    glx.draw(pHeat, {
      uSrc: hA.tex, uPx: [1 / hA.w, 1 / hA.h], uA: [lastX, lastY], uB: [ptr.x, ptr.y], uAsp: asp,
      uAmt: moving ? .36 + .64 * Math.min(1, speed / 3) : 0, uRad: .025 + .06 * Math.min(1, speed / 3), uDecay: dt / 9,
    }, hB);
    [hA, hB] = [hB, hA];
    lastX = ptr.x; lastY = ptr.y;
    const n = ctx.small ? 6 : 8;
    for (let i = 0; i < n; i++) pass(false);
    glx.draw(pShow, { uSrc: A.tex, uSize: [W, H] });
    // once it has been perfectly calm for a while there is nothing left to do here
    calm = u0 <= 0 && !moving ? calm + dt : 0;
    if (calm > 14 && !left) { left = true; ctx.leave(); }
  });

  return {
    canvas,
    dispose() { stop(); ac.abort(); const x = glx.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}

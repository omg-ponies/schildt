// Night, rain, a lantern room forty metres above the sea. One lamp, heavy on its bearings,
// follows the visitor. What it finds out there is larger than it should be. Units: metres.
import { stage, pointer, loop, governor } from '../kit.js';

const COMMON = `
uniform vec3 uCam, uFwd, uRight, uUp, uLamp, uAim;
uniform float uF, uT;
const float R0=.9, TAN=.03, SIG=.0011;
const vec3 LAMP=vec3(1.,.9,.72);
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
// light arriving at a point from the lamp: a flat-topped core and a faint spill around it
float beamK(vec3 X, float spill){
  vec3 v=X-uLamp; float s=dot(v,uAim); if(s<1.) return 0.;
  float R=R0+s*TAN, x=length(v-uAim*s)/R, x2=x*x;
  return (exp(-x2*x2*1.1)+spill*exp(-x2*.06))*(R0/R)*exp(-SIG*s-max(X.y-300.,0.)/260.);
}
float beamE(vec3 X){ return beamK(X,.005); }`;

const SCENE = COMMON + `
uniform vec2 uRes, uWinCell;
uniform vec3 uMoonDir;
uniform float uMoon, uWin;
const float C=300.;
const mat2 ROT=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=ROT*p*2.03+7.1; a*=.5; } return s; }
float box2(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
bool pierOn(vec2 id){ return h(id+3.1)<.82||id==uWinCell; }

float pier(vec3 p, vec2 id){
  float a=17.+13.*h(id+.7);
  float lv=max(p.y,0.)/150.;
  float hw=a-1.2*floor(lv)+2.4*smoothstep(.9,.93,fract(lv))+max(0.,32.-p.y)*.32;
  vec2 ap=abs(p.xz);
  float rib=.9*pow(.5+.5*cos(min(ap.x,ap.y)*6.2832/(a*.5)),3.);
  float d=box2(p.xz,vec2(hw+rib));
  d=max(d,(ap.x+ap.y-hw*1.75)*.7071);
  return max(d,p.y-(520.+900.*h(id+9.3)))*.85;
}
// what spans between two neighbouring piers; q.x runs from the centre of one to the other
float span(vec3 q, vec2 ia, vec2 ib){
  if(!pierOn(ia)||!pierOn(ib)) return 1e4;
  float d=1e4, mid=C*.5;
  if(h(ia*1.7+ib*3.1)<.72){            // the arcade
    float yc=150.+80.*h(ia+ib+5.), r=C*.44;
    float wall=box2(vec2(q.y-(yc-59.),q.z),vec2(59.,5.5));
    float arch=r-length(vec2(q.x-mid,q.y-(yc-10.-r)));
    d=min(max(wall,arch),box2(vec2(q.y-(yc+2.),q.z),vec2(4.,9.)));
  }
  if(h(ia*2.3+ib*1.3+11.)<.5){         // a stair, from one up to the next
    float hA=230.+380.*h(ia+ib*2.+17.), rise=(h(ia*3.+ib+23.)-.5)*320.;
    float yc=hA+rise*(floor(clamp(q.x/C,0.,1.)*30.)+.5)/30.;
    d=min(d,box2(vec2(q.y-yc,q.z),vec2(5.,7.))*.75);
  }
  return max(d,abs(q.x-mid)-mid);
}
float map(vec3 p){
  vec2 id=floor(p.xz/C+.5), l=p.xz-id*C;
  float d=1e4;
  if(pierOn(id)) d=pier(vec3(l.x,p.y,l.y),id);
  float ex=floor(p.x/C), ez=floor(p.z/C);
  d=min(d,span(vec3(p.x-ex*C,p.y,l.y),vec2(ex,id.y),vec2(ex+1.,id.y)));
  d=min(d,span(vec3(p.z-ez*C,p.y,l.x),vec2(id.x,ez),vec2(id.x,ez+1.)));
  return min(d,C*.5-max(abs(l.x),abs(l.y))+70.);
}
float march(vec3 ro, vec3 rd, float tmax, int n){
  float t=.5;
  for(int i=0;i<90;i++){
    if(i>=n) break;
    float d=map(ro+rd*t);
    if(d<.0015*t+.02) return t;
    t+=d;
    if(t>tmax) break;
  }
  return -1.;
}
vec3 normalAt(vec3 p){
  vec2 e=vec2(.06,-.06);
  return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
}
vec3 stone(vec3 X, vec3 n){
  float along=abs(n.x)>abs(n.z)?X.z:X.x;
  float crs=floor(X.y/1.3), fy=fract(X.y/1.3);
  float bxf=along/2.9+.5*mod(crs,2.), fx=fract(bxf);
  float hb=h(vec2(floor(bxf),crs)+.37);
  float joint=min(min(fy,1.-fy)*1.3,min(fx,1.-fx)*2.9);
  vec3 alb=vec3(.44,.42,.37)*(.68+.46*hb)*(.86+.28*vn(vec2(along,X.y)*3.1));
  if(abs(n.y)<.6) alb*=mix(.3,1.,smoothstep(0.,.1,joint));
  alb*=mix(1.,.42,smoothstep(.42,.72,fbm(vec2(along*.09,X.y*.011)+3.)));        // where the rain runs
  alb=mix(alb,vec3(.025,.045,.03),smoothstep(26.,5.,X.y+12.*vn(vec2(along*.07,7.))));   // weed
  vec2 sl=(fract(vec2(along/8.7,X.y/19.5))-.5)*vec2(8.7,19.5);
  if(abs(n.y)<.5&&abs(sl.x)<.28&&abs(sl.y)<1.2) alb*=.04;                       // slits
  vec3 ld=normalize(uLamp-X);
  float E=beamE(X), nl=max(dot(n,ld),0.);
  vec3 c=LAMP*E*(alb*(.18+.82*nl)+.1*pow(nl,24.));
  c+=uMoon*.0009*vec3(.6,.72,.9)*alb*(.3+max(dot(n,uMoonDir),0.));
  vec2 id=floor(X.xz/C+.5), l=X.xz-id*C;
  if(id==uWinCell&&n.x<-.5&&abs(l.y+9.)<.85&&abs(X.y-86.)<1.5) c+=vec3(1.,.6,.22)*uWin*.4*(.7+.3*step(.06,abs(l.y+9.)));
  return c;
}
vec3 sky(vec3 rd){
  if(uMoon<=0.) return vec3(0.);
  float ca=dot(rd,uMoonDir);
  vec2 cq=rd.xz/(abs(rd.y)+.14)*1.2+uT*.003;
  float cl=fbm(cq)*.62+.38*fbm(cq*2.6+5.);
  float thin=smoothstep(.72,.28,cl);
  float v=exp((ca-1.)*22.)*.008*(.4+thin)+exp((ca-1.)*900.)*.1*thin*thin+.0006*(.5+thin);
  return vec3(.62,.72,.9)*v*uMoon*exp(-max(rd.y,0.)*1.5);
}
vec4 waves(vec2 x, float dist){
  vec2 g=vec2(0.); float hg=0., k, ph;
  float far=1./(1.+dist*.004);
  k=6.2832/71.; ph=dot(vec2(.8,.6),x)*k+uT*.9;   g+=vec2(.8,.6)*(1.2*k*cos(ph));  hg+=1.2*sin(ph);
  k=6.2832/37.; ph=dot(vec2(.28,.96),x)*k+uT*1.25; g+=vec2(.28,.96)*(.6*k*cos(ph)); hg+=.6*sin(ph);
  k=6.2832/19.; ph=dot(vec2(-.5,.87),x)*k+uT*1.7;  g+=vec2(-.5,.87)*(.33*k*cos(ph))*far; hg+=.33*sin(ph);
  k=6.2832/11.; ph=dot(vec2(.95,-.3),x)*k+uT*2.3;  g+=vec2(.95,-.3)*(.18*k*cos(ph))*far; hg+=.18*sin(ph);
  vec2 q=x*.33+vec2(uT*.3,uT*.22);
  float n0=fbm(q), nx=fbm(q+vec2(.3,0.)), nz=fbm(q+vec2(0.,.3));
  g+=vec2(nx-n0,nz-n0)/.3*.8*far;
  return vec4(normalize(vec3(-g.x,1.,-g.y)),hg);
}
// the stretch of a ray that lies inside the beam
vec2 inBeam(vec3 ro, vec3 rd, float t0, float t1){
  float tn=TAN*1.5, c2=1./(1.+tn*tn);
  vec3 A=uLamp-uAim*(R0/TAN), co=ro-A;
  float da=dot(rd,uAim), ca=dot(co,uAim);
  float a=da*da-c2, b=2.*(da*ca-dot(rd,co)*c2), c=ca*ca-dot(co,co)*c2;
  float disc=b*b-4.*a*c;
  float r1=t0, r2=t1;
  if(disc>0.&&abs(a)>1e-7){ float sq=sqrt(disc); r1=(-b-sq)/(2.*a); r2=(-b+sq)/(2.*a); if(r1>r2){ float w=r1; r1=r2; r2=w; } }
  r1=clamp(r1,t0,t1); r2=clamp(r2,t0,t1);
  float lo=1e9, hi=-1e9;
  for(int i=0;i<3;i++){
    float s0=i==0?t0:(i==1?r1:r2), s1=i==0?r1:(i==1?r2:t1);
    if(s1-s0<1e-3) continue;
    vec3 v=ro+rd*(.5*(s0+s1))-A; float s=dot(v,uAim);
    if(s>0.&&s*s>c2*dot(v,v)){ lo=min(lo,s0); hi=max(hi,s1); }
  }
  return vec2(lo,hi);
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec3 ro=uCam, rd=normalize(uFwd*uF+uRight*p.x+uUp*p.y);
  float tS=march(ro,rd,2600.,84);
  float tO=rd.y<-.0005?-ro.y/rd.y:-1.;
  vec3 col; float tHit=2600.;
  if(tO>0.&&tO<5000.&&(tS<0.||tO<tS)){
    vec3 X=ro+rd*tO; vec4 wn=waves(X.xz,tO); vec3 n=wn.xyz;
    float F=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);
    vec3 rr=reflect(rd,n); rr.y=abs(rr.y)+.02; rr=normalize(rr);
    vec3 rc=sky(rr);
    float t2=march(X+vec3(0.,.4,0.),rr,1400.,40);
    if(t2>0.){ vec3 X2=X+rr*t2; rc=stone(X2,normalAt(X2))*exp(-SIG*t2); }
    float E=beamE(X);
    vec3 hl=normalize(normalize(uLamp-X)-rd);
    float foam=smoothstep(8.,1.,map(X)+4.*vn(X.xz*.35+uT*.25))*.55+smoothstep(1.25,2.1,wn.w)*.25;
    foam*=.5+.5*vn(X.xz*1.9+uT*.4);
    vec3 sub=vec3(.012,.075,.066)*(.5+.5*smoothstep(-1.,1.7,wn.w));
    col=F*rc+LAMP*E*((1.-F)*sub*8.+foam*1.1+pow(max(dot(n,hl),0.),300.)*14.)+foam*uMoon*.0012;
    col*=exp(-SIG*tO); tHit=tO;
  } else if(tS>0.){
    vec3 X=ro+rd*tS;
    col=stone(X,normalAt(X))*exp(-SIG*tS); tHit=tS;
  } else col=sky(rd);
  // the beam itself, where there is rain and haze for it to light
  vec2 sg=inBeam(ro,rd,.4,min(tHit,2600.));
  if(sg.y>sg.x){
    float jit=h(gl_FragCoord.xy+fract(uT*7.13)*91.), acc=0.;
    for(int i=0;i<20;i++){
      float f=(float(i)+jit)/20., t=mix(sg.x,sg.y,f*f);
      vec3 X=ro+rd*t;
      acc+=beamE(X)*(1.+2.5*smoothstep(250.,700.,X.y))*exp(-SIG*t)*f;
    }
    col+=LAMP*acc*(sg.y-sg.x)*.1*SIG*.3;
  }
  o=vec4(col,1.);
}`;

const DOWN = `
uniform sampler2D uA; uniform vec2 uPx;
void main(){ o=.25*(texture(uA,uv+uPx*vec2(1.,1.))+texture(uA,uv+uPx*vec2(-1.,1.))+texture(uA,uv+uPx*vec2(1.,-1.))+texture(uA,uv+uPx*vec2(-1.,-1.))); }`;
const BLUR = `
uniform sampler2D uA; uniform vec2 uDir;
void main(){
  vec4 s=texture(uA,uv)*.2;
  for(int i=1;i<6;i++){ float w=exp(-float(i*i)/4.5)*.2; s+=(texture(uA,uv+uDir*float(i)*1.4)+texture(uA,uv-uDir*float(i)*1.4))*w; }
  o=s/.752;
}`;

const COMP = COMMON + `
uniform sampler2D uA, uB;
uniform vec2 uRes;
uniform float uExp;
void main(){
  vec2 q=gl_FragCoord.xy/uRes, p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec3 rd=normalize(uFwd*uF+uRight*p.x+uUp*p.y);
  vec2 ang=vec2(atan(rd.x,rd.z),asin(rd.y))*57.2958;     // where on the lantern glass, in degrees
  // drops on the outside of the glass, each a small upside-down picture of what is behind it
  vec2 gc=ang/1.15, ci=floor(gc), cf=fract(gc), uvS=q; float rim=0.;
  if(h(ci)<.16){
    vec2 dv=cf-(.28+.44*vec2(h(ci+1.7),h(ci+5.3))); dv.y*=.8;
    float r=.05+.11*h(ci+9.1), dl=length(dv);
    if(dl<r){ uvS=q-dv/r*.11; rim=smoothstep(.5,1.,dl/r); }
  }
  vec3 col=texture(uA,uvS).rgb+texture(uB,uvS).rgb*.34+texture(uB,q).rgb*rim*.3;
  // rain, seen only where it falls through the light
  for(int i=0;i<5;i++){
    float t=4.*pow(1.9,float(i)), cd=2.+.35*t, len=28.6/t;
    float E=beamK(uCam+rd*t,0.);
    if(E<1e-4) continue;
    float x=(ang.x+ang.y*.09)*cd, cx=floor(x), fx=fract(x)-.5;
    float y=(ang.y+uT*516./t*(.85+.3*h(vec2(cx,float(i)))))/(len*3.)+h(vec2(cx,7.+float(i)))*50.;
    float cy=floor(y), fy=fract(y);
    float on=step(h(vec2(cx,cy)+float(i)*13.),.22);
    col+=LAMP*E*on*smoothstep(.05*cd,0.,abs(fx))*smoothstep(0.,.08,fy)*smoothstep(.34,.2,fy)*.5/sqrt(t);
  }
  // the lantern's glazing bars, between the visitor and everything
  float ba=abs(fract(ang.x/30.+.5)-.5)*30.;
  float bar=max(smoothstep(.8,.5,ba),smoothstep(.55,.3,abs(ang.y+15.)));
  col=col*(1.-bar)+vec3(.00013,.0001,.00007)*bar;
  col=1.-exp(-col*uExp);
  col=pow(col,vec3(1./2.2));
  o=vec4(col+(h(gl_FragCoord.xy+fract(uT)*53.)+h(gl_FragCoord.yx+fract(uT)*29.)-1.)/255.,1.);
}`;

const C = 300;
const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };

export function mount(host, ctx) {
  const s = stage(host, { scale: 1, maxPx: ctx.small ? 1700 : 2400 });
  if (!s) return null;
  const { glx } = s;
  if (!glx.floatOK) { s.lose(); s.canvas.remove(); return null; }
  const pScene = glx.program(SCENE), pDown = glx.program(DOWN), pBlur = glx.program(BLUR), pComp = glx.program(COMP);
  const ac = new AbortController();
  const ptr = pointer(ac.signal);
  const slow = governor();
  const q = ctx.params, R = Math.random;

  let quality = ctx.small ? .5 : .56, A, B1, B2;
  function alloc() {
    for (const t of [A, B1, B2]) glx.free(t);
    const w = Math.max(2, Math.round(s.w * quality)), h = Math.max(2, Math.round(s.h * quality));
    A = glx.target(w, h, { float: true });
    B1 = glx.target(w >> 2, h >> 2, { float: true }); B2 = glx.target(w >> 2, h >> 2, { float: true });
  }
  alloc();

  // somewhere in the colonnade, between four piers
  const cell = [Math.floor(R() * 400) - 200, Math.floor(R() * 400) - 200];
  const cam = [(cell[0] + .5) * C, 40, (cell[1] + .5) * C];
  const winCell = [cell[0] + 2, cell[1] + 1];
  const win = [winCell[0] * C - 23 - cam[0], 86 - cam[1], winCell[1] * C - 9 - cam[2]];
  const winYaw = Math.atan2(win[0], win[2]), winPitch = Math.atan2(win[1], Math.hypot(win[0], win[2]));
  const pitch = .12;
  let yaw = winYaw - .2 - R() * .1, yawV = 0;
  let ly = yaw - .25, lp = -.08, lyV = 0, lpV = 0;      // the lamp: heading and tilt
  let winOn = 1, winHit = 0, winBack = 0;
  const moonAz = yaw + (R() - .5) * 1.1, moonAt = q.has('moon') ? -200 : 40 + R() * 60;
  const CAP = 12 * Math.PI / 180;

  const stop = loop((t, dt, raw) => {
    ptr.tick(dt);
    if (slow(raw) && quality > .34) { quality *= .84; alloc(); }
    if (s.fit()) alloc();
    const f = 1.75 * Math.max(.62, Math.min(1, s.aspect * 1.1));
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const fwd = [sy * cp, sp, cy * cp], right = [cy, 0, -sy], up = [-sy * sp, cp, -cy * sp];

    // where the visitor is pointing, or, left alone, where the lamp feels like looking
    let ty, tp;
    if (ptr.seen && ptr.idle < 10) {
      const px = (ptr.x - .5) * s.aspect, py = ptr.y - .5;
      const d = [fwd[0] * f + right[0] * px + up[0] * py, fwd[1] * f + up[1] * py, fwd[2] * f + right[2] * px + up[2] * py];
      ty = Math.atan2(d[0], d[2]); tp = Math.atan2(d[1], Math.hypot(d[0], d[2]));
    } else {
      ty = yaw + .3 * Math.sin(t * .13) + .12 * Math.sin(t * .31);
      tp = .03 + .1 * Math.sin(t * .09 + 2) + .3 * Math.max(0, Math.sin(t * .043) - .55);
    }
    // a heavy lamp: critically damped, and it will not be hurried
    const W = 2.3;
    lyV += (W * W * wrap(ty - ly) - 2 * W * lyV) * dt; lpV += (W * W * (tp - lp) - 2 * W * lpV) * dt;
    const sp2 = Math.hypot(lyV, lpV); if (sp2 > CAP) { lyV *= CAP / sp2; lpV *= CAP / sp2; }
    ly += lyV * dt; lp = Math.max(-.6, Math.min(1.1, lp + lpV * dt));
    const aim = [Math.sin(ly) * Math.cos(lp), Math.sin(lp), Math.cos(ly) * Math.cos(lp)];
    // the room turns after the lamp, later and slower
    const off = wrap(ly - yaw), want = Math.abs(off) > .2 ? Math.sign(off) * Math.min(.09, (Math.abs(off) - .2) * .9) : 0;
    yawV += (want - yawV) * Math.min(1, dt * 1.5); yaw += yawV * dt;

    // someone out there has a light on, until the lamp finds them
    const near = Math.hypot(wrap(ly - winYaw) * Math.cos(winPitch), lp - winPitch);
    if (winOn) { winHit = near < .035 ? winHit + dt : 0; if (winHit > .3) { winOn = 0; winBack = 45 + R() * 60; } }
    else if (near > .45 && (winBack -= dt) < 0) { winOn = 1; winHit = 0; }

    const moon = Math.max(0, Math.min(1, (t - moonAt) / 120)), me = -.03 + .2 * moon;
    const u = {
      uCam: cam, uFwd: fwd, uRight: right, uUp: up, uF: f, uT: t, uAim: aim,
      uLamp: [cam[0] - fwd[0] * .4, cam[1] + 3.3, cam[2] - fwd[2] * .4],
    };
    glx.draw(pScene, {
      ...u, uRes: [A.w, A.h], uWinCell: winCell, uWin: winOn, uMoon: moon * moon * (3 - 2 * moon),
      uMoonDir: [Math.sin(moonAz) * Math.cos(me), Math.sin(me), Math.cos(moonAz) * Math.cos(me)],
    }, A);
    glx.draw(pDown, { uA: A.tex, uPx: [1 / A.w, 1 / A.h] }, B1);
    glx.draw(pBlur, { uA: B1.tex, uDir: [1 / B1.w, 0] }, B2);
    glx.draw(pBlur, { uA: B2.tex, uDir: [0, 1 / B1.h] }, B1);
    glx.draw(pComp, { ...u, uA: A.tex, uB: B1.tex, uRes: [s.w, s.h], uExp: 26 });
  });

  return {
    canvas: s.canvas,
    dispose() { stop(); ac.abort(); s.lose(); },
  };
}

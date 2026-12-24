// A drawing sheet: ink on vellum, a section through a building that has no outside.
// The building is not modelled; it is hashed, one bay of one storey of one slice at a time.
// A drag (or the wheel) slides the sheet over the building, which has no edge in any direction.
// The plane it is cut on creeps forward by itself; two fingers pinching move it by hand.
// Units: metres. Dev: ?z=<m> starts the cut there.
import { stage, pointer, loop, governor } from '../kit.js';

// Everything in the building faces the viewer squarely, so a ray along z never needs to march:
// each slice answers "where along this ray do I become solid" exactly.
const GEOM = `
uniform vec2 uRes, uPan;
uniform float uCut, uSpan, uT;
const float B=5.4, S=3.8, D=6.6, WT=.34, FT=.36;
float H(float a,float b,float c,float ch){
  vec3 p=fract(vec3(a,b,c)*vec3(.1031,.1030,.0973)+ch*.1379);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float kind(float i,float k){   // 0 ordinary, 1 half a storey out of step, 2 shaft, 3 open court
  if(H(floor(i*.5),floor(k/3.),5.,6.)<.06) return 3.;
  float r=H(i,k,7.,5.);
  return r<.07?2.:(r<.27?1.:0.);
}
float edge(float i,float k){ return (i+.2+.6*H(i,k,0.,1.))*B; }
float level(float j,float k,float sp){ return (j+.3*H(j,k,sp,3.)+sp*.5)*S; }

bool slab(float k, vec2 p, out float z, out float mat, out float lit){
  float zk=k*D;
  float i0=floor(p.x/B), ib=p.x<edge(i0,k)?i0-1.:i0;
  float xl=edge(ib,k), w=edge(ib+1.,k)-xl, u=p.x-xl, uu=u-w*.5;
  float kd=kind(ib,k), kl=kind(ib-1.,k), kr=kind(ib+1.,k);
  mat=1.; lit=0.; z=max(zk,uCut);
  if(kd>2.5){
    if(u<WT*.5&&kl<2.5) return true;
    if(u>w-WT*.5&&kr<2.5) return true;
    return false;
  }
  if(kd>1.5){
    // lift shaft: walls, guide rails, a car that is always on its way somewhere
    if(u<WT*.5||u>w-WT*.5) return true;
    float za=zk+.34*D;
    if(uCut<za+2.){
      float band=floor(p.y/(S*14.)+.5);
      float cy=S*(band*14.+3.2*sin(uT*.06+H(ib,k,band,9.)*6.283));
      float du=abs(uu), cw=w*.5-WT*.5-.3;
      if(abs(p.y-cy)<1.3&&du<cw){
        z=max(za,uCut); lit=1.;
        mat=(abs(p.y-cy)<1.05&&du<cw-.25&&du>.04)?3.:1.;
        return true;
      }
      if(abs(du-.22)<.018&&p.y>cy){ z=max(za+1.,uCut); return true; }
      if(abs(du-cw-.12)<.035){ z=max(za+1.,uCut); return true; }
    }
    z=max(zk+D-WT,uCut);
    return true;
  }
  float sp=kd>.5?1.:0.;
  float j0=floor(p.y/S-sp*.5), jb=p.y<level(j0,k,sp)?j0-1.:j0;
  float yf=level(jb,k,sp), h=level(jb+1.,k,sp)-yf, v=p.y-yf, b=v-FT*.5;
  if(u<WT*.5&&!(kl==kd&&H(ib,jb,k,8.)<.22)) return true;
  if(u>w-WT*.5&&!(kr==kd&&H(ib+1.,jb,k,8.)<.22)) return true;
  float ty=H(ib,jb,k,4.);
  bool stair=ty>=.10&&ty<.18;
  bool noFloor=H(ib,jb,k,9.)<.14||abs(H(ib,jb-1.,k,4.)-.14)<.04;
  bool noCeil=H(ib,jb+1.,k,9.)<.14||stair;
  if(v<FT*.5&&!noFloor) return true;
  if(v>h-FT*.5&&!noCeil) return true;
  bool furn=!noFloor;
  if(furn){
    if(ty<.10&&!noCeil){            // barrel vault
      float hs=h*.52; vec2 e=vec2(uu/(w*.5-WT*.5),(v-hs)/(h-FT*.5-.14-hs));
      if(v>hs&&dot(e,e)>1.) return true;
    } else if(ty>=.18&&ty<.24){     // tiers rising away from the viewer
      if(b<1.5){ z=max(zk+.1*D*ceil(b/.25),uCut); return true; }
    } else if(ty>=.24&&ty<.30){     // a tank, full
      float du=abs(uu), hw=w*.5-1.;
      if(b<1.1&&abs(du-hw)<.1) return true;
      if(b<.95&&du<hw){ mat=2.; return true; }
    }
  }
  float best=1e9, bm=1.;
  float L=step(.6,fract(H(ib,jb,k,13.)+floor(uT/(25.+50.*H(ib,jb,k,14.)))*.381));
  float za=zk+.26*D;
  if(furn&&uCut<za+1.2){
    bool s=false;
    if(stair){
      float dir=H(ib,jb,k,15.)<.5?1.:-1.;
      float a=(dir*uu+w*.5-WT*.5-.25)/(w-WT-.5);
      s=a>0.&&a<1.&&v<FT*.5+ceil(a*17.)/17.*h&&v>FT*.5+a*h-.42;
    } else if(ty>=.30&&ty<.46){     // columns
      float nC=w>5.4?3.:2.;
      float cu=(fract(u/w*nC)-.5)*w/nC;
      s=abs(cu)<.19+.1*step(h-FT*.5-.28,v)+.07*step(b,.16);
    } else if(ty>=.46&&ty<.50){     // a ladder
      float lu=uu-(H(ib,jb,k,16.)-.5)*(w-2.);
      s=abs(abs(lu)-.24)<.028||(abs(lu)<.24&&fract(v/.3)<.11);
    }
    if(s) best=max(za,uCut);
  }
  float zb=zk+.58*D;
  if(furn&&uCut<zb+.3){
    bool s=false; float m=1.;
    float lm=H(ib,jb,k,17.);
    if(lm<.3&&!noCeil&&ty>=.10){    // a lamp on a cord
      float lu=abs(uu-(lm-.15)*4.), lv=h-FT*.5-v, len=.7+H(ib,jb,k,18.)*.9;
      s=(lu<.014&&lv<len)||(lv>len&&lv<len+.26&&lu<.07+(lv-len)*.75);
    }
    float fg=H(ib,jb,k,19.);
    if(!s&&fg<.09&&!(ty>=.18&&ty<.30)){   // somebody
      float a=uu-(fg/.09-.5)*(w-2.2);
      float aa=abs(a);
      if(length(vec2(a,b-1.66))<.1||(b>1.5&&b<1.58&&aa<.04)||(b>.86&&b<1.5&&aa<.105+.085*smoothstep(.9,1.42,b)-.05*smoothstep(1.42,1.5,b))
        ||(b>.8&&b<1.44&&abs(aa-.235)<.032)||(b<.9&&abs(aa-.07)<.055-.02*smoothstep(.9,0.,b))){ s=true; m=4.; }
    }
    if(s){ float zz=max(zb,uCut); if(zz<best){ best=zz; bm=m; } }
  }
  if(furn&&ty>=.50&&ty<.525){       // a ball
    float r=min(h-FT,w-WT)*.36; vec2 c=vec2(uu,b-r); float q=r*r-dot(c,c);
    if(q>0.){ float sq=sqrt(q), zc=zk+.5*D; if(uCut<zc+sq){ float zs=max(zc-sq,uCut); if(zs<best){ best=zs; bm=1.; } } }
  }
  float zz=max(zk+D-WT,uCut);
  if(zz<best){
    float op=H(ib,jb,k,11.), off=(H(ib,jb,k,12.)-.5)*(w-2.4);
    bool open=false; float m=1.;
    if(noFloor){
      if(op<.3) open=true;
      else if(op<.6&&abs(uu)<w*.26&&v>h*.25&&v<h*.8) m=(abs(uu)<.03||abs(fract(v/1.1)-.5)<.03)?1.:3.;
    } else if(op<.2) open=true;
    else if(op<.48) open=abs(uu-off)<.5&&b<2.1;
    else if(op<.64){
      float aw=w*.3, ah=min(h-FT-1.9,aw);
      open=abs(uu)<aw&&(b<1.5||(uu*uu/(aw*aw)+(b-1.5)*(b-1.5)/(ah*ah)<1.));
    } else if(op<.86){
      if(abs(uu-off)<.8&&b>.95&&b<2.25) m=(abs(uu-off)<.03||abs(b-1.6)<.03)?1.:3.;
    }
    if(!open){ best=zz; bm=m; }
  }
  if(best<1e8){ z=best; mat=bm; lit=L; return true; }
  return false;
}
void main(){
  vec2 p=uPan+(gl_FragCoord.xy-.5*uRes)/uRes.y*uSpan;
  float k0=floor(uCut/D), z=0., mat=0., lit=0.; bool hit=false;
  for(int n=0;n<10;n++){ if(slab(k0+float(n),p,z,mat,lit)){ hit=true; break; } }
  o=hit?vec4(z-uCut,mat,lit,1.):vec4(1e3,0.,0.,1.);
}`;

const INK = `
uniform sampler2D uG;
uniform vec2 uRes, uPan;
uniform float uSpan, uT, uPx, uMargin;
const vec2 DIR[8]=vec2[8](vec2(1.,0.),vec2(.707,.707),vec2(0.,1.),vec2(-.707,.707),vec2(-1.,0.),vec2(-.707,-.707),vec2(0.,-1.),vec2(.707,-.707));
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
vec4 G(vec2 fc){ return texture(uG,fc/uRes); }
bool cutSolid(vec4 g){ return g.r<.001&&g.g>.5&&g.g<2.5; }
void main(){
  vec2 fc=gl_FragCoord.xy, s=fc/uPx;
  // the hand is never quite steady, and the line is redrawn a few times a second
  float boil=floor(uT*4.);
  vec2 q=fc+(vec2(vn(s*.021+boil*7.3),vn(s.yx*.021+boil*3.1+40.))-.5)*1.5*uPx;
  vec4 g=G(q);
  float d=g.r, m=g.g; bool po=cutSolid(g);
  float heavy=0., bold=0., fine=0., near=1e3;
  for(int i=0;i<8;i++){
    heavy+=float(cutSolid(G(q+DIR[i]*2.5*uPx))!=po);
    vec4 a=G(q+DIR[i]*1.4*uPx);
    if(abs(a.r-d)>.12||abs(a.g-m)>.5){ bold+=1.; near=min(near,min(a.r,d)); }
    vec4 c=G(q+DIR[i]*.8*uPx);
    if(abs(c.r-d)>.12||abs(c.g-m)>.5){ fine+=1.; near=min(near,min(c.r,d)); }
  }
  float fade=exp(-near/30.);
  float ink=(near<8.5?smoothstep(.5,3.,bold):smoothstep(.5,3.,fine)*.8)*fade;
  ink=max(ink,smoothstep(.5,3.,heavy));
  vec2 wp=uPan+(q-.5*uRes)/uRes.y*uSpan;
  float mpp=uSpan/uRes.y*uPx;     // metres in one CSS pixel
  float pf=exp(-d/30.);
  float tone=1.;
  if(po&&m<1.5){
    float c=(wp.x+wp.y)/(mpp*9.)+(vn(wp*.45)-.5)*.5;
    float press=.5+.5*vn(vec2(floor(c)*7.1,(wp.x-wp.y)*.8));
    ink=max(ink,smoothstep(.38,.46,abs(fract(c)-.5))*press*.92);
    tone=.95;
  } else if(m>1.5&&m<2.5){
    float r=wp.y/(mpp*6.5), row=floor(r);
    float dash=step(.45,vn(vec2(wp.x*1.2+row*13.7,row)));
    ink=max(ink,smoothstep(.36,.46,abs(fract(r)-.5))*dash*.7*pf);
  } else if(m>3.5){
    ink=max(ink,.94*pf);
  } else if(m>2.5){
    float c=(wp.x-wp.y)/.8, id=floor(c);
    float t=smoothstep(.44,.48,abs(fract(c)-.5))*step(.72,h21(vec2(id,3.)))*step(.5,vn(vec2((wp.x+wp.y)*1.4,id)));
    ink=max(ink,t*.5*pf);
  }
  // the sheet
  float fib=vn(s*vec2(.9,.05))*.5+vn(s*vec2(.04,.7)+9.)*.5;
  float mott=vn(s*.006)*.6+vn(s*.021+3.)*.4;
  vec2 cc=fc/uRes-.5;
  vec3 paper=vec3(.925,.895,.82)*(.94+.06*mott)*(.975+.05*fib)*(1.-.22*dot(cc,cc));
  vec2 dd=abs(fc-.5*uRes)-(.5*uRes-uMargin);
  float sd=max(dd.x,dd.y);
  vec2 a=vec2(uRes.x-uMargin-fc.x,fc.y-uMargin);
  vec2 T=vec2(min(.34*uRes.x,270.*uPx),70.*uPx);
  bool block=a.x<T.x&&a.y<T.y;
  float rule=smoothstep(1.5*uPx,.7*uPx,abs(sd));
  if(sd>0.||block){
    ink=0.; tone=1.; g.b=0.;
    if(block&&sd<0.){
      rule=max(rule,smoothstep(1.2*uPx,.5*uPx,min(abs(a.x-T.x),abs(a.y-T.y))));
      float thin=min(abs(a.x-T.x*.42),a.x<T.x*.42?min(abs(a.y-T.y/3.),abs(a.y-T.y*2./3.)):1e3);
      vec2 mk=a-vec2(T.x*.82,T.y*.5);
      thin=min(thin,abs(length(mk)-T.y*.26));
      thin=min(thin,max(abs(mk.y),abs(mk.x)-T.y*.42));
      rule=max(rule,smoothstep(.9*uPx,.3*uPx,thin)*.8);
    }
  }
  if(g.b>.5&&!po&&d<900.) paper*=mix(vec3(1.),vec3(1.,.935,.64)*(.94+.09*vn(wp*.7)),.82*exp(-d/45.));
  ink=max(ink,rule)*(.86+.14*vn(s*.35));
  vec3 col=mix(paper*tone,vec3(.1,.09,.125),clamp(ink,0.,1.));
  o=vec4(col+(h21(fc+fract(uT)*61.)-.5)*.02,1.);
}`;

export function mount(host, ctx) {
  const s = stage(host, { scale: 1, maxPx: ctx.small ? 1700 : 2600 });
  if (!s) return null;
  const { glx } = s;
  if (!glx.floatOK) { s.lose(); s.canvas.remove(); return null; }
  const pGeom = glx.program(GEOM), pInk = glx.program(INK);
  const ac = new AbortController();
  const ptr = pointer(ac.signal);
  const slow = governor();
  const R = Math.random;
  let G = glx.target(s.w, s.h, { float: true, linear: false });

  let cut = ctx.params.has('z') ? +ctx.params.get('z') : R() * 3000, vx = 0, vy = 0, fingers = 0, pinch = null, skip = 0;
  const pan = [(R() - .5) * 4000, (R() - .5) * 1200];
  const driftX = (R() < .5 ? -1 : 1) * (.05 + R() * .09), driftZ = .14 + R() * .16;

  // two fingers: the distance between them is how far in the cut is
  const touch = e => {
    const n = e.touches.length;
    if (n !== fingers) { fingers = n; pinch = null; skip = 3; vx = vy = 0; }
    if (n === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinch !== null) cut += (d - pinch) / Math.min(innerWidth, innerHeight) * 9;
      pinch = d;
    }
  };
  for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(n, touch, { signal: ac.signal, passive: true });

  const stop = loop((t, dt, raw) => {
    ptr.tick(dt);
    if (slow(raw) && s.scale > .55) s.scale *= .82;
    if (s.fit()) { glx.free(G); G = glx.target(s.w, s.h, { float: true, linear: false }); }
    const span = Math.max(25, 12.5 / s.aspect);
    if (skip > 0) skip--;
    else if (ptr.down && fingers < 2) {
      const dx = -ptr.dx * span * s.aspect, dy = -ptr.dy * span;      // the paper follows the finger
      pan[0] += dx; pan[1] += dy;
      vx += (dx / dt - vx) * Math.min(1, dt * 14); vy += (dy / dt - vy) * Math.min(1, dt * 14);
    } else if (fingers < 2) {
      pan[0] += vx * dt; pan[1] += vy * dt;
      const f = Math.exp(-dt * 1.7); vx *= f; vy *= f;
    }
    const mpp = span / innerHeight;
    pan[0] += ptr.wheelX * mpp; pan[1] -= ptr.wheel * mpp; ptr.wheel = ptr.wheelX = 0;
    cut += driftZ * dt;
    pan[0] += driftX * dt;
    const px = s.w / innerWidth;
    const u = { uRes: [s.w, s.h], uPan: pan, uSpan: span, uT: t, uCut: cut };
    glx.draw(pGeom, u, G);
    glx.draw(pInk, { ...u, uG: G.tex, uPx: px, uMargin: Math.round((ctx.small ? 9 : 20) * px) });
  });

  return {
    canvas: s.canvas,
    dispose() { stop(); ac.abort(); s.lose(); },
  };
}

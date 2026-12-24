// A potato, filmed the way a 1990s luxury saloon was launched. Six shots, then it holds.
// Everything is raymarched: no geometry, no textures. Units are centimetres.
import { stage, pointer, loop, governor } from '../kit.js';

const SCENE = `
uniform vec2 uRes;
uniform float uTan, uSeed, uK, uMode, uFocus, uAp, uTheta, uBlur, uBR, uRp, uLump, uPars;
uniform vec3 uRo, uFw, uRt, uUp, uPc, uAx, uAy, uAz, uSkin, uSun, uSunW;
uniform vec3 uEc[3];
uniform vec3 uEr[3];
uniform vec4 uEye[6];
uniform vec3 uLp[3];
uniform vec3 uLu[3];
uniform vec3 uLv[3];
uniform vec3 uLc[3];
uniform vec4 uCr[4];

float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x), mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x), mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x), f.y), f.z);
}
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
float fbm2(vec3 p){ return vn(p)*.6+vn(mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*p*2.1+5.)*.4; }
float dots(vec3 p){
  vec3 i=floor(p-.5), f=p-i; float d=9.;
  for(int x=0;x<2;x++) for(int y=0;y<2;y++) for(int z=0;z<2;z++){
    vec3 g=vec3(float(x),float(y),float(z));
    d=min(d, length(f-g-.25-.5*h33(i+g)));
  }
  return d;
}

float ell(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
vec3 loc(vec3 p){ p-=uPc; return vec3(dot(p,uAx),dot(p,uAy),dot(p,uAz)); }
vec3 wld(vec3 n){ return uAx*n.x+uAy*n.y+uAz*n.z; }
float body(vec3 p){
  float d=ell(p-uEc[0],uEr[0]);
  d=smin(d,ell(p-uEc[1],uEr[1]),uK);
  d=smin(d,ell(p-uEc[2],uEr[2]),uK);
  return d+uLump*(sin(p.x*.9+uSeed)*sin(p.y*1.3+uSeed*1.7)*sin(p.z*1.1+uSeed*.6)*.9+sin(p.x*.37+p.z*.5+uSeed*2.));
}
float sdP(vec3 p){
  float d=body(p);
  for(int i=0;i<6;i++){
    float s=length(p-uEye[i].xyz)-uEye[i].w;
    float h=max(.3-abs(d+s),0.)/.3;
    d=max(d,-s)+h*h*.075;
  }
  return d;
}
float marchP(vec3 ro, vec3 rd, float tmax){
  vec3 oc=ro-uPc; float b=dot(oc,rd), c=dot(oc,oc)-uBR*uBR, h=b*b-c;
  if(h<0.) return -1.;
  h=sqrt(h);
  float t=max(-b-h,0.), te=min(-b+h,tmax);
  for(int i=0;i<80;i++){
    if(t>te) return -1.;
    float d=sdP(loc(ro+rd*t));
    if(d<.0015*t+.002) return t;
    t+=d*.8;
  }
  return -1.;
}
float shadowP(vec3 ro, vec3 rd, float k){
  vec3 oc=ro-uPc; float b=dot(oc,rd), c=dot(oc,oc)-uBR*uBR, h=b*b-c;
  if(h<0.) return 1.;
  h=sqrt(h);
  if(-b+h<0.) return 1.;
  float t=max(-b-h,.05), te=-b+h, res=1.;
  for(int i=0;i<30;i++){
    if(t>te) break;
    float d=sdP(loc(ro+rd*t));
    res=min(res,k*d/t);
    if(d<.004) return 0.;
    t+=clamp(d,.12,2.);
  }
  return clamp(res,0.,1.);
}

vec3 toRoad(vec3 p){ p.x+=uRp; float c=cos(uTheta), s=sin(uTheta); return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z); }
vec3 dirRoad(vec3 d){ float c=cos(uTheta), s=sin(uTheta); return vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z); }

vec3 skyR(vec3 d, float soft){
  d=normalize(d);
  float e=d.y, sd=max(dot(d,uSun),0.);
  vec3 c=mix(vec3(1.25,.52,.18), vec3(.30,.48,.62), smoothstep(-.03,.2,e));
  c=mix(c, vec3(.035,.08,.22), smoothstep(.1,.75,e));
  c+=vec3(1.3,.55,.22)*pow(sd,9.)*.45;
  c+=vec3(1.6,1.15,.75)*pow(sd,mix(1400.,30.,soft))*mix(22.,1.5,soft);
  if(soft<.5 && e>0.){
    vec2 cp=d.xz/(e+.09);
    float cl=fbm(vec3(cp.x*.33,cp.y*.33,2.));
    cl=smoothstep(.5,.74,cl)*smoothstep(0.,.07,e);
    c=mix(c, vec3(1.35,.58,.4)*(.3+pow(sd,2.))+vec3(.08,.09,.16), cl*.6);
  }
  return c;
}
vec3 bgR(vec3 d){
  vec3 dn=normalize(d); float e=dn.y; vec2 a=normalize(dn.xz);
  vec3 c=skyR(dn,0.);
  vec3 hz=skyR(vec3(dn.x,.03,dn.z),1.);
  float m1=.015+.11*fbm(vec3(a*2.2,1.))+.015*fbm(vec3(a*11.,4.));
  float m2=-.05+.13*fbm(vec3(a*3.1,7.))+.012*fbm(vec3(a*17.,2.));
  if(e<m1) c=mix(vec3(.10,.13,.22), hz, .45+.35*smoothstep(m1,m1-.2,e));
  if(e<m2) c=mix(vec3(.03,.04,.075), hz, .15+.5*smoothstep(m2,m2-.25,e));
  return c;
}

float rect(vec3 p, vec3 r, int i, float rough){
  float lu=length(uLu[i]), lv=length(uLv[i]);
  if(lu<.01) return 0.;
  vec3 nl=normalize(cross(uLu[i],uLv[i]));
  float dn=dot(r,nl);
  if(abs(dn)<1e-4) return 0.;
  float t=dot(uLp[i]-p,nl)/dn;
  if(t<=0.) return 0.;
  vec3 h=p+r*t-uLp[i];
  float x=abs(dot(h,uLu[i]))/lu, y=abs(dot(h,uLv[i]))/lv;
  float s=(rough*rough*t*1.6+rough*2.+.06)/max(abs(dn),.25);
  float cx=min(clamp((lu+s-x)/(2.*s),0.,1.), lu/s);
  float cy=min(clamp((lv+s-y)/(2.*s),0.,1.), lv/s);
  return min(cx,1.)*min(cy,1.);
}

vec3 lit(vec3 p, vec3 n, vec3 v, vec3 alb, float rough, float damp, float ao){
  vec3 r=reflect(-v,n); float nv=max(dot(n,v),0.);
  float F=.04+.3*pow(1.-nv,5.);
  vec3 col=vec3(0);
  if(uMode<.5){
    for(int i=0;i<3;i++){
      float lu=length(uLu[i]), lv=length(uLv[i]);
      if(lu<.01) continue;
      vec3 uu=uLu[i]/lu, vv=uLv[i]/lv, nl=normalize(cross(uu,vv));
      vec3 h=p-uLp[i];
      vec3 q=uLp[i]+uu*clamp(dot(h,uu),-lu,lu)+vv*clamp(dot(h,vv),-lv,lv);
      vec3 L=q-p; float d2=dot(L,L); L*=inversesqrt(d2);
      float area=4.*lu*lv;
      float E=area*abs(dot(L,nl))/(d2+area*.3);
      col+=alb*uLc[i]*E*max((dot(n,L)+.2)/1.2,0.)*.32*ao;
      col+=uLc[i]*(rect(p,r,i,rough)*F*.7+rect(p,r,i,.1)*F*damp)*ao;
      col+=uLc[i]*E*pow(1.-nv,3.)*.05*ao;
    }
  } else {
    vec3 sunC=vec3(1.,.6,.3)*5.5;
    float nl=max((dot(n,uSunW)+.15)/1.15,0.);
    vec3 skyA=mix(vec3(.2,.13,.09), vec3(.20,.30,.48), n.y*.5+.5)*1.1;
    col+=alb*(sunC*nl*.32+skyA)*ao;
    col+=skyR(dirRoad(r),1.)*F*.55*ao;
    col+=sunC*pow(max(dot(r,uSunW),0.),30.)*F*2.5;
    col+=sunC*pow(1.-nv,2.5)*max(dot(-v,uSunW),0.)*.4*ao;
  }
  return col;
}

vec3 shadeP(vec3 pw, vec3 rd){
  vec3 pl=loc(pw);
  vec2 e=vec2(1.,-1.)*.012;
  vec3 nl=normalize(e.xyy*sdP(pl+e.xyy)+e.yyx*sdP(pl+e.yyx)+e.yxy*sdP(pl+e.yxy)+e.xxx*sdP(pl+e.xxx));
  float eyeD=9.;
  for(int i=0;i<6;i++) eyeD=min(eyeD,(length(pl-uEye[i].xyz)-uEye[i].w)/max(uEye[i].w,.01));
  float f1=fbm(pl*.5+uSeed), f2=fbm(pl*2.1+4.);
  float net=1.-abs(vn(pl*5.2+uSeed)*2.-1.); net=smoothstep(.82,1.,net);
  float dt=dots(pl*1.7);
  float lent=smoothstep(.16,.07,dt);
  vec3 alb=uSkin*(.7+.65*f1)*(.85+.3*f2);
  alb=mix(alb, alb*vec3(.66,.58,.5), net*.7*(1.-uPars));
  alb=mix(alb, uSkin*vec3(1.55,1.6,1.7), lent*.55);
  float dirt=smoothstep(.56,.78,fbm(pl*.8+uSeed*3.))*(1.-uPars*.6);
  alb=mix(alb, vec3(.07,.05,.035), dirt*.8);
  float pit=smoothstep(.15,-.5,eyeD);
  alb=mix(alb, vec3(.085,.05,.035), pit*.85);
  alb=mix(alb, alb*1.25, smoothstep(.5,.15,abs(eyeD-.25))*.4);
  if(uPars>.5){ float rg=smoothstep(.75,1.,sin(pl.x*5.+fbm(pl*1.5)*5.)); alb=mix(alb, alb*.72, rg*.6); }
  // bump
  float eps=.03;
  vec3 pb=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*pl*6.;
  float h0=fbm2(pb), hx=fbm2(pb+vec3(eps*6.,0,0)), hy=fbm2(pb+vec3(0,eps*6.,0)), hz=fbm2(pb+vec3(0,0,eps*6.));
  vec3 g=(vec3(hx,hy,hz)-h0)/eps*mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
  g+=nl*lent*0.;
  nl=normalize(nl-(g-nl*dot(g,nl))*(.035+dirt*.05));
  vec3 n=wld(nl);
  float ao=1.;
  for(int i=1;i<=3;i++){ float hh=.25*float(i); ao-=(hh-sdP(pl+nl*hh))*.22/float(i); }
  ao=clamp(ao,0.,1.)*(.35+.65*smoothstep(-.3,3.5,pw.y));
  float rough=.5+dirt*.3;
  return lit(pw,n,-rd,alb,rough,(.4-dirt*.35)*(1.-pit),ao);
}

vec3 bokeh(vec2 s, float mir){
  vec3 acc=vec3(0);
  for(int i=0;i<18;i++){
    float fi=float(i);
    vec3 h=h33(vec3(fi*7.3+floor(uSeed*10.),3.1,9.7));
    float a=fi/18.*6.2832+h.x*.3;
    float rad=380.+h.y*220.;
    vec3 lp=vec3(cos(a)*rad, 5.+h.z*h.z*150., sin(a)*rad);
    if(mir>.5) lp.y=-lp.y;
    vec3 v=lp-uRo; float z=dot(v,uFw);
    if(z<10.) continue;
    vec2 c=vec2(dot(v,uRt),dot(v,uUp))/(z*uTan);
    float rc=2.*uAp*abs(z-uFocus)/z+.0035;
    float q=length((s-c)/vec2(.66,1.))/rc;
    if(q>1.05) continue;
    float disc=smoothstep(1.,.93,q)*(1.+.55*smoothstep(.72,1.,q));
    float cl=length(c);
    vec2 c2=c-c/max(cl,.001)*rc*.55*min(cl/1.4,1.);
    disc*=smoothstep(1.,.95,length((s-c2)/vec2(.66,1.))/(rc*1.22));
    disc*=.85+.3*vn(vec3((s-c)/rc*2.5,fi));
    vec3 lc=mix(vec3(1.,.6,.26), vec3(.32,.78,1.), step(.58,fract(fi*.618+uSeed)));
    lc=mix(lc, vec3(1.,.94,.88), step(.82,h.x));
    acc+=lc*disc*(.6+2.2*h.y)*14./(1.+pow(rc/.006,1.5));
  }
  return acc;
}

vec3 floorS(vec3 p, vec3 rd, out float rp){
  float w1=fbm(vec3(p.xz*.05,1.));
  float rough=mix(.03,.11,smoothstep(.38,.68,w1));
  vec3 n=normalize(vec3((vn(vec3(p.xz*.12,2.))-.5)*.006+(vn(vec3(p.xz*2.,5.))-.5)*.002, 1., (vn(vec3(p.xz*.12,7.))-.5)*.006));
  vec3 r=reflect(rd,n);
  float F=.04+.96*pow(1.-max(dot(-rd,n),0.),5.);
  vec3 refl=vec3(0);
  float t=marchP(p+vec3(0,.01,0),r,300.);
  rp=t>0.?1.:0.;
  if(t>0.) refl=shadeP(p+r*t,r);
  else for(int i=0;i<3;i++) refl+=uLc[i]*rect(p,r,i,rough)*1.1;
  float ao=clamp(sdP(loc(p))/3.5,0.,1.);
  vec3 dif=vec3(0);
  for(int i=0;i<3;i++){
    float lu=length(uLu[i]), lv=length(uLv[i]);
    if(lu<.01) continue;
    vec3 L=uLp[i]-p; float d2=dot(L,L); L*=inversesqrt(d2);
    vec3 nl=normalize(cross(uLu[i],uLv[i]));
    float E=4.*lu*lv*abs(dot(L,nl))/(d2+lu*lv)*max(L.y,0.);
    dif+=uLc[i]*E*(i==0?shadowP(p+vec3(0,.02,0),L,5.):1.);
  }
  return refl*F+dif*.012*(.3+.7*ao);
}

vec3 roadS(vec3 pr, vec3 pw, vec3 d, vec3 rd, float t){
  float r=length(pr.xz), s=atan(pr.z,pr.x)*uRp, lane=r-(uRp-150.);
  float L=max(uBlur,1.);
  vec3 alb=vec3(.05,.05,.055)*(.55+.9*fbm(vec3(r*.7,s*.011,3.)));
  alb*=1.+.25*smoothstep(60.,20.,abs(abs(lane)-150.));
  float edge=smoothstep(9.,5.,abs(abs(lane)-285.));
  float dash=clamp((200.-abs(mod(s,1200.)-600.)+L*.5)/L,0.,1.)*smoothstep(9.,5.,abs(lane));
  alb=mix(alb, vec3(.5,.5,.47)*(.8+.3*vn(vec3(r*.5,s*.02,1.))), max(edge,dash)*.9);
  float sh=smoothstep(300.,330.,abs(lane));
  alb=mix(alb, vec3(.085,.07,.055)*(.5+fbm(vec3(r*.45,s*.012,9.))), sh);
  float shd=shadowP(pw+vec3(0,.03,0),uSunW,7.);
  float ao=.35+.65*clamp(sdP(loc(pw))/4.,0.,1.);
  vec3 sunC=vec3(1.,.6,.3)*5.5;
  vec3 col=alb*(sunC*max(uSunW.y,0.)*.32*shd+vec3(.16,.24,.38))*ao;
  float F=.04+.96*pow(1.-max(-rd.y,0.),5.);
  vec3 rr=reflect(d,vec3(0,1,0));
  rr.y+=.02;
  col+=skyR(rr,1.)*F*(.34-.25*sh)*(.4+.6*shd)*(.5+fbm(vec3(r*.2,s*.004,5.)));
  vec3 hz=skyR(vec3(d.x,.03,d.z),1.);
  return mix(col,hz,1.-exp(-t*.00005));
}

void main(){
  vec2 s=uv*2.-1.; s.x*=uRes.x/uRes.y;
  vec3 ro=uRo, rd=normalize(uFw+(uRt*s.x+uUp*s.y)*uTan);
  float tP=marchP(ro,rd,1e5);
  float tF=rd.y<-1e-4?-ro.y/rd.y:1e9;
  vec3 col=vec3(0); float dep=-1.;
  if(tP>0.&&tP<tF){ col=shadeP(ro+rd*tP,rd); dep=tP; }
  else if(uMode<.5){
    float tc=1e9; int ci=-1;
    for(int i=0;i<4;i++){
      vec3 oc=ro-uCr[i].xyz; float b=dot(oc,rd), c=dot(oc,oc)-uCr[i].w*uCr[i].w, h=b*b-c;
      if(h>0.){ float tt=-b-sqrt(h); if(tt>0.&&tt<tc){ tc=tt; ci=i; } }
    }
    if(ci>=0&&tc<tF){
      vec3 p=ro+rd*tc, n=normalize(p-uCr[ci].xyz);
      n=normalize(n+(h33(floor(p*9.))-.5)*.5);
      col=lit(p,n,-rd,vec3(.1,.065,.04),.9,0.,1.); dep=tc;
    } else if(tF<1e8){
      vec3 p=ro+rd*tF; float rp;
      col=floorS(p,rd,rp); dep=tF;
      for(int i=0;i<4;i++){ float dd=length(p.xz-uCr[i].xz); col*=1.-.7*smoothstep(uCr[i].w*2.2,uCr[i].w*.6,dd)*smoothstep(3.,0.,uCr[i].y); }
      float F=.04+.96*pow(1.-max(-rd.y,0.),5.);
      vec3 bk=bokeh(s,0.);
      if(rp<.5) bk+=bokeh(s,1.)*F;
      col+=bk;
    } else {
      for(int i=0;i<3;i++) col+=uLc[i]*rect(ro,rd,i,0.)*1.6;
      col+=bokeh(s,0.);
    }
  } else {
    vec3 o=toRoad(ro), d=dirRoad(rd);
    float Rr=uRp+560.;
    float A=dot(d.xz,d.xz), B=dot(o.xz,d.xz), C=dot(o.xz,o.xz)-Rr*Rr;
    float tR=(-B+sqrt(max(B*B-A*C,0.)))/max(A,1e-6);
    vec3 pf=o+d*tF;
    bool fl=tF<1e8&&length(pf.xz)<Rr+45.;
    if(fl){ col=roadS(pf,ro+rd*tF,d,rd,tF); dep=tF; }
    else { col=bgR(d); dep=1e4; }
    if(!fl||tF>tR){
      float yR=o.y+d.y*tR;
      vec3 pr=o+d*tR;
      float sR=atan(pr.z,pr.x)*uRp;
      if(yR>42.&&yR<72.){
        float ph=(yR-42.)/30.;
        vec3 er=vec3(normalize(pr.xz),0.).xzy;
        vec3 n=normalize(-er+vec3(0.,cos(ph*12.566)*1.3,0.));
        col=skyR(reflect(d,n),1.)*.5+vec3(.03,.035,.045);
        col*=.75+.25*vn(vec3(sR*.004,yR*.3,1.));
        dep=tR;
      } else if(yR>0.&&yR<=42.){
        float L=max(uBlur,1.);
        float cov=clamp((7.+L*.5-abs(mod(sR,400.)-200.))/L,0.,1.)*min(1.,14./L+.25);
        col=mix(col, vec3(.07,.08,.1), cov);
      }
    }
  }
  o=vec4(col,dep);
}`;

const BRIGHT = `
uniform sampler2D uSrc; uniform vec2 uPx; uniform float uCut, uStride;
void main(){
  vec3 a=vec3(0); float w=0.;
  for(int i=-14;i<=14;i++){
    float f=float(i), k=exp(-f*f/70.);
    vec3 c=texture(uSrc,uv+vec2(f*uPx.x*uStride,0.)).rgb;
    c=max(c-uCut,0.); a+=c*k; w+=k;
  }
  o=vec4(a/w,1.);
}`;

const DOF = `
uniform sampler2D uSrc; uniform vec2 uPx; uniform float uFocus, uApPx, uMaxR;
float coc(float d){ return d<0.?0.:min(abs(d-uFocus)/max(d,.01)*uApPx, uMaxR); }
void main(){
  vec4 c=texture(uSrc,uv);
  float c0=coc(c.a), d0=c.a<0.?1e6:c.a;
  vec3 acc=c.rgb; float ws=1.;
  float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=1;i<44;i++){
    float fi=float(i);
    float r=sqrt((fi-jit*.9)/44.)*uMaxR, a=fi*2.39996+jit*6.2832;
    vec4 sm=texture(uSrc,uv+vec2(cos(a)*.66,sin(a))*r*uPx);
    sm.rgb=min(sm.rgb,vec3(7.));
    float cs=coc(sm.a);
    if((sm.a<0.?1e6:sm.a)>d0) cs=clamp(cs,c0,c0*2.);
    float w=smoothstep(r-1.5,r+.5,cs);
    acc+=sm.rgb*w; ws+=w;
  }
  o=vec4(acc/ws,1.);
}`;

const COMP = `
uniform sampler2D uImg, uStreak; uniform vec4 uPic; uniform float uT, uExp, uFade, uStreakK;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 fc=gl_FragCoord.xy, q=(fc-uPic.xy)/uPic.zw;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.){ o=vec4(0,0,0,1); return; }
  vec2 c=q-.5;
  vec3 col;
  col.r=texture(uImg,q+c*.0022).r; col.g=texture(uImg,q).g; col.b=texture(uImg,q-c*.0022).b;
  vec3 st=texture(uStreak,q).rgb;
  col+=(vec3(.22,.45,1.)*dot(st,vec3(.4,.4,.2))*.5+st*.06)*uStreakK;
  col*=uExp;
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
  float l=dot(col,vec3(.3,.6,.1));
  col=mix(col*vec3(.82,1.02,1.12)+vec3(0.,.006,.012), col, smoothstep(0.,.4,l));
  col=mix(col, col*vec3(1.07,1.,.88), smoothstep(.35,1.,l));
  col*=1.-.55*pow(length(c*vec2(1.,.8))*1.25,2.6);
  col=pow(max(col,0.),vec3(1./2.2));
  float g=h12(fc+fract(uT*7.13)*311.)-.5;
  col+=g*.035*(1.-.5*l);
  o=vec4(col*uFade,1.);
}`;

const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mix = (a, b, k) => a + (b - a) * k;
const sat = x => Math.max(0, Math.min(1, x));
const ease = t => { t = sat(t); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => mul(a, 1 / (len(a) || 1));

function makeTuber(seed, parsnip) {
  const r = rng(seed);
  const T = { parsnip, seed: r() * 20 };
  if (parsnip) {
    T.ec = [-6, 0, 0, 0, 0, 0, 7.5, 0, 0];
    T.er = [3.5, 2.9, 2.9, 5, 2.2, 2.2, 6.5, 1, 1];
    T.k = 2.2; T.lump = .06; T.skin = [.66, .55, .33]; T.br = 16;
  } else {
    T.ec = [-2.1 - r(), (r() - .5) * .7, (r() - .5) * .7, 1.2 + r() * .8, (r() - .5) * .6, (r() - .5) * .6, 3.2 + r() * 1.3, (r() - .5) * .9, (r() - .5) * .9];
    T.er = [4 + r() * .7, 3.1 + r() * .5, 3.3 + r() * .5, 4.3 + r() * .4, 3.5 + r() * .4, 3.2 + r() * .4, 2.9 + r() * .9, 2.5 + r() * .5, 2.6 + r() * .5];
    T.k = 2.5; T.lump = .22; T.skin = [.36, .22, .11]; T.br = 10;
  }
  const ell = (x, y, z, i) => {
    const rx = T.er[i * 3], ry = T.er[i * 3 + 1], rz = T.er[i * 3 + 2];
    x -= T.ec[i * 3]; y -= T.ec[i * 3 + 1]; z -= T.ec[i * 3 + 2];
    const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
    return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
  };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  const body = (x, y, z) => smin(smin(ell(x, y, z, 0), ell(x, y, z, 1), T.k), ell(x, y, z, 2), T.k) +
    T.lump * (Math.sin(x * .9 + T.seed) * Math.sin(y * 1.3 + T.seed * 1.7) * Math.sin(z * 1.1 + T.seed * .6) * .9 + Math.sin(x * .37 + z * .5 + T.seed * 2));
  // points on the surface, for resting it on the floor and for placing the eyes
  const N = 700, pts = [], nrm = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, rr = Math.sqrt(1 - y * y), a = i * 2.399963;
    const d = [Math.cos(a) * rr, y, Math.sin(a) * rr];
    let p = mul(d, T.br + 4);
    for (let j = 0; j < 60; j++) { const s = body(p[0], p[1], p[2]); if (s < .001) break; p = sub(p, mul(d, s * .7)); }
    const e = .01, b0 = body(p[0], p[1], p[2]);
    pts.push(p);
    nrm.push(norm([body(p[0] + e, p[1], p[2]) - b0, body(p[0], p[1] + e, p[2]) - b0, body(p[0], p[1], p[2] + e) - b0]));
  }
  T.pts = pts;
  // the roll at which it sits lowest
  let best = 0, bh = 1e9;
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let lo = 1e9;
    for (const p of pts) lo = Math.min(lo, c * p[1] - s * p[2]);
    if (-lo < bh) { bh = -lo; best = a; }
  }
  T.rest = best;
  // eyes: the first faces sideways so a camera can look into it
  T.eyes = new Float32Array(24).fill(99);
  T.eyeN = [1, 0, 0]; T.eyeP = [T.br * .5, 0, 0];
  if (!parsnip) {
    const c = Math.cos(best), s = Math.sin(best), chosen = [];
    const wy = v => c * v[1] - s * v[2];
    for (let tries = 0; tries < 4000 && chosen.length < 6; tries++) {
      const i = Math.floor(r() * N), p = pts[i], n = nrm[i];
      if (wy(p) < bh * -.2) continue;
      if (chosen.length === 0 && tries < 3000 && (Math.abs(wy(n)) > .3 || Math.abs(n[0]) > .75 || wy(p) + bh < 2.2)) continue;
      if (chosen.some(j => len(sub(pts[j], p)) < 3.2)) continue;
      chosen.push(i);
    }
    chosen.forEach((i, k) => {
      const w = .3 + r() * .3, p = add(pts[i], mul(nrm[i], w * .4));
      T.eyes.set([p[0], p[1], p[2], w], k * 4);
    });
    if (chosen.length) { T.eyeP = pts[chosen[0]]; T.eyeN = nrm[chosen[0]]; }
  }
  return T;
}

export function mount(host, ctx) {
  const s = stage(host, { scale: 1, maxPx: 1800 });
  if (!s) return null;
  const { glx } = s;
  const pScene = glx.program(SCENE), pBright = glx.program(BRIGHT), pDof = glx.program(DOF), pComp = glx.program(COMP);
  const ac = new AbortController();
  const ptr = pointer(ac.signal);
  const q = ctx.params;
  const only = q.has('shot') ? +q.get('shot') : -1;

  let T, clock, yaw, yawV, roll, rollV, sweep, rev, left = false;
  const crumbs = [];
  function begin() {
    T = makeTuber((Math.random() * 1e9) | 0, q.has('parsnip') || Math.random() < .02);
    clock = q.has('at') ? +q.get('at') : 0; yaw = 0; yawV = 0; roll = 0; rollV = 0; sweep = 1; rev = 0;
    crumbs.length = 0;
    for (let i = 0; i < 4; i++) crumbs.push({ p: [0, -50, 0], v: [0, 0, 0], r: .2, live: false });
  }
  begin();

  let tScene, tDof, tA, tB, rw = 0, rh = 0, quality = 1;
  const tooSlow = governor();
  const pic = [0, 0, 1, 1];
  function layout() {
    const W = s.w, H = s.h;
    let ph = W / H > 1.5 ? Math.min(H, Math.round(W / 2.39)) : Math.round(H * .8);
    pic[0] = 0; pic[1] = Math.round((H - ph) / 2); pic[2] = W; pic[3] = ph;
    const k = Math.min(.85, 1150 / Math.max(W, ph)) * quality;
    const w = Math.max(16, Math.round(W * k)), h = Math.max(16, Math.round(ph * k));
    if (w === rw && h === rh) return;
    rw = w; rh = h;
    for (const t of [tScene, tDof, tA, tB]) glx.free(t);
    tScene = glx.target(rw, rh, { float: true });
    tDof = glx.target(rw, rh, { float: true });
    tA = glx.target(rw >> 2, rh >> 2, { float: true });
    tB = glx.target(rw >> 2, rh >> 2, { float: true });
  }

  const SHOTS = [1.2, 7, 7, 7, 7, 8, 13];
  const S = { L: [0, 1, 2].map(() => ({ p: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0], c: [0, 0, 0] })) };
  const light = (i, p, u, v, c, k = 1) => { const l = S.L[i]; l.p = p; l.u = u; l.v = v; l.c = mul(c, k); };
  const WHITE = [1, .95, .86], TEAL = [.45, .9, 1.05], AMBER = [1.05, .58, .26];

  function frame(t, dt, raw) {
    ptr.tick(dt);
    s.fit();
    if (tooSlow(raw) && quality > .45) quality *= .82;   // keep up on slow machines by rendering fewer pixels
    layout();

    clock += dt;
    let shot = 0, tt = clock;
    if (only >= 0) { shot = Math.min(only, SHOTS.length - 1); tt = clock % SHOTS[shot]; }
    else {
      while (shot < SHOTS.length - 1 && tt > SHOTS[shot]) { tt -= SHOTS[shot]; shot++; }
      if (shot === SHOTS.length - 1 && tt > SHOTS[shot]) {
        if (q.has('solo')) { begin(); return; }
        if (!left) { left = true; ctx.leave(); }
        tt = SHOTS[shot];
      }
    }
    const k = tt / SHOTS[shot];

    // the visitor may spin it, sweep the lights and rev it; none of this stops the edit
    if (ptr.down) yawV += ptr.dx * 26;
    if (ptr.presses) { ptr.presses = 0; sweep = 0; }
    if (Math.abs(ptr.wheel) > 30) {
      rev = Math.min(1.4, rev + Math.abs(ptr.wheel) * .004);
      const c = crumbs.find(c => !c.live || c.p[1] < .3 && Math.abs(c.v[1]) < 1);
      if (c && rev > .5 && shot !== 5) {
        const a = Math.random() * 6.28;
        c.p = [Math.cos(a) * 3, 3 + Math.random() * 2, Math.sin(a) * 3 + 1];
        c.v = [Math.cos(a) * (8 + Math.random() * 14), 6 + Math.random() * 10, Math.sin(a) * (8 + Math.random() * 14)];
        c.r = .12 + Math.random() * .16; c.live = true;
      }
    }
    ptr.wheel = 0;
    rev *= Math.exp(-dt * 3.5);
    sweep = Math.min(1, sweep + dt / 1.1);
    yawV *= Math.exp(-dt * 1.3);
    yaw += yawV * dt;
    rollV += (-roll * 160 - rollV * 5 + (Math.random() - .5) * rev * 900 + yawV * yawV * .02 * Math.sin(yaw * 3)) * dt;
    roll += rollV * dt;
    for (const c of crumbs) if (c.live) {
      c.v[1] -= 980 * dt;
      c.p = add(c.p, mul(c.v, dt));
      if (c.p[1] < c.r) { c.p[1] = c.r; c.v[1] = Math.abs(c.v[1]) * .35; c.v[0] *= .6; c.v[2] *= .6; if (c.v[1] < 4) c.v = [0, 0, 0]; }
    }

    // shot list
    let mode = 0, ro, ta, up = [0, 1, 0], vfov, focus = null, ap, psi = yaw, exp = 1, theta = 0, blur = 0, extraRoll = 0, lift = 0;
    for (let i = 0; i < 3; i++) light(i, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]);
    const sw = Math.sin(sweep * Math.PI * 2) * (1 - sweep) * 70;
    let fade = 1;
    if (shot === 0) { ro = [0, 3, 36]; ta = [0, 3.6, 0]; vfov = 15; ap = .02; fade = 0; }
    else if (shot === 1) {
      ro = [mix(-5, 5, k), 3, 36]; ta = [0, 3.7, 0]; vfov = 15; ap = .02;
      light(0, [sw, 8.5, -62], [75, 0, 0], [0, 1.1, 0], TEAL, 11 * ease(k * 2.4));
      light(1, [sw, 60, -22], [40, 0, 0], [0, 0, 6], WHITE, 2.6 * ease((k - .55) * 2.5));
    } else if (shot === 2) {
      const x = mix(-9, 9, ease(k));
      ro = [x, 5.4, 12.5]; ta = [x + 1.6, 3.7, 0]; vfov = 26; ap = .05; focus = 9.4;
      light(0, [mix(42, -42, k) + sw, 45, 8], [30, 0, 0], [0, 0, 7], WHITE, 9);
      light(1, [-60, 18, 30 + sw], [0, 0, 30], [0, 9, 0], AMBER, 4);
      light(2, [sw, 22, -50], [60, 0, 0], [0, 5, 0], TEAL, 5);
    } else if (shot === 3) { vfov = 17; ap = .085; }
    else if (shot === 4) {
      const a = .12 * k;
      ro = [0, 62, .01]; ta = [0, 0, 0]; up = [Math.sin(a), 0, -Math.cos(a)]; vfov = 19; ap = .03;
      psi = yaw + tt * .55;
      light(0, [-46, 70, sw], [0, 0, 60], [5, 0, 0], WHITE, 9);
      light(1, [46, 70, -sw], [0, 0, 60], [5, 0, 0], WHITE, 9);
      light(2, [sw, 60, -50], [50, 0, 0], [0, 0, 4], TEAL, 7);
    } else if (shot === 5) {
      mode = 1; vfov = 15; ap = .02; exp = .62;
      theta = -.85 + 1500 * tt / 6000; blur = 62;
      psi = Math.PI / 2 + .3 + .06 * Math.sin(tt * 2.1) + yaw;
      extraRoll = .05 * Math.sin(tt * 17) * (.5 + .5 * Math.sin(tt * 3.3)) + .03 * Math.sin(tt * 41);
      lift = .12 * Math.abs(Math.sin(tt * 23)) * (.5 + .5 * Math.sin(tt * 5.1));
      const sh = [Math.sin(tt * 13) * .25 + Math.sin(tt * 31) * .1, Math.sin(tt * 17) * .18, 0];
      ro = add([-76, 6.5, 56], sh); ta = [2 + Math.sin(tt * 1.3) * 1.2, 8.6 + sh[1] * .5, -2];
    } else {
      const c = ease(tt / 3.6);
      ro = [-33, mix(19, 12.5, c), 37]; ta = [1.5, -1.2, 0]; vfov = 17; ap = .035;
      const f = ease(tt / 1.2);
      light(0, [-10 + sw, 55, 18], [38, 0, 0], [0, 0, 10], WHITE, 9 * f);
      light(1, [30 + sw, 20, -50], [45, 0, 10], [0, 5, 0], TEAL, 7 * f);
      light(2, [60, 10, 25 + sw], [0, 0, 28], [0, 6, 0], AMBER, 3.5 * f);
    }

    // the tuber's pose: turntable yaw, then rocking about its long axis, resting on its own lumps
    const a = T.rest + roll + extraRoll, ca = Math.cos(a), sa = Math.sin(a), cy = Math.cos(psi), sy = Math.sin(psi);
    const ax = [cy, 0, -sy], ay = [sy * sa, ca, cy * sa], az = [sy * ca, -sa, cy * ca];
    let lo = 1e9;
    for (const p of T.pts) lo = Math.min(lo, ca * p[1] - sa * p[2]);
    const jit = rev * .12;
    const pc = [(Math.random() - .5) * jit, -lo + lift, (Math.random() - .5) * jit];
    const world = p => add(pc, add(add(mul(ax, p[0]), mul(ay, p[1])), mul(az, p[2])));

    if (shot === 3) {
      const e = world(T.eyeP), n = add(add(mul(ax, T.eyeN[0]), mul(ay, T.eyeN[1])), mul(az, T.eyeN[2]));
      const h = norm([n[0], 0, n[2]]);
      ro = add(e, mul(h, 17)); ro[1] = Math.max(2.2, e[1] + 1.2);
      ro = add(ro, mul(cross(h, [0, 1, 0]), mix(-1.2, 1.2, k)));
      ta = add(e, [0, -.3, 0]);
      focus = mix(440, len(sub(ro, e)), ease((tt - 2) / 2.6));
      const side = cross(h, [0, 1, 0]);
      light(0, add([sw, 52, 0], mul(h, 6)), mul(side, 34), mul(h, 30), WHITE, 4.5);
      light(1, add(add(pc, mul(h, -46)), [0, 16, 0]), mul(side, 42), [0, 5, 0], TEAL, 6);
      light(2, add(add(pc, mul(side, 55)), mul(h, 20)), mul(h, 22), [0, 8, 0], AMBER, 3);
    }
    const fw = norm(sub(ta, ro)), rt = norm(cross(fw, up)), uu = cross(rt, fw);
    if (focus === null) focus = len(sub(pc, ro)) - 2.5;
    const asp = pic[2] / pic[3];
    let tan = Math.tan(vfov * Math.PI / 360);
    if (asp < 2.39) tan *= 2.39 / asp * (asp < 1 ? .62 : 1);

    const sunAz = -.5, sunEl = .1;
    const sun = [Math.cos(sunEl) * Math.cos(sunAz), Math.sin(sunEl), Math.cos(sunEl) * Math.sin(sunAz)];
    const ct = Math.cos(-theta), st = Math.sin(-theta);
    const sunW = [ct * sun[0] - st * sun[2], sun[1], st * sun[0] + ct * sun[2]];
    const flat = key => S.L.flatMap(l => l[key]);

    glx.draw(pScene, {
      uRes: [rw, rh], uTan: tan, uSeed: T.seed, uK: T.k, uMode: mode, uFocus: focus, uAp: ap, uTheta: theta, uBlur: blur,
      uBR: T.br, uRp: 6000, uLump: T.lump, uPars: T.parsnip ? 1 : 0,
      uRo: ro, uFw: fw, uRt: rt, uUp: uu, uPc: pc, uAx: ax, uAy: ay, uAz: az, uSkin: T.skin, uSun: sun, uSunW: sunW,
      uEc: T.ec, uEr: T.er, uEye: T.eyes,
      uLp: flat('p'), uLu: flat('u'), uLv: flat('v'), uLc: flat('c'),
      uCr: crumbs.flatMap(c => [c.p[0], c.p[1], c.p[2], c.r]),
    }, tScene);
    glx.draw(pBright, { uSrc: tScene.tex, uPx: [1 / rw, 1 / rh], uCut: mode ? 2.2 : 1.1, uStride: 4 }, tA);
    glx.draw(pBright, { uSrc: tA.tex, uPx: [4 / rw, 4 / rh], uCut: 0, uStride: 3 }, tB);
    glx.draw(pDof, { uSrc: tScene.tex, uPx: [1 / rw, 1 / rh], uFocus: focus, uApPx: ap * rh, uMaxR: 26 * rh / 720 }, tDof);
    glx.draw(pComp, { uImg: tDof.tex, uStreak: tB.tex, uPic: pic, uT: t, uExp: exp, uFade: fade, uStreakK: shot === 1 ? .12 : 1 });
  }

  const stop = loop(frame);
  return {
    canvas: s.canvas,
    dispose() { stop(); ac.abort(); s.lose(); },
  };
}

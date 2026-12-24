// Pause. A home video on a television, stopped. Nothing answers except the scroll wheel (or a
// drag), which is the jog dial of the machine. The tape is fourteen seconds long and wears
// where it is looked at. Run off either end, or wear a stretch through, and there is only
// snow; then the snow turns out to be something else.
// The tape is one of pause1.jpg .. pause<TAPES>.jpg next to this file, never the one seen last
// time: 182 frames of real video, 288x216 each, 14 across and 13 down, 12.5 a second, paused
// 6 s in (dev/tape.sh cuts one from any video file). If it does not load, or with ?drawn, the
// tape is a drawn one: a dive, stopped at the top.
// Units for the drawn tape: metres and tape seconds, 0 = the top of the dive.
// Dev: ?at=<s> start there, ?wear=<0..1>, ?snow (tape gives out at once), ?ants=<s> (start
// that far into the snow), ?tape=<n>, ?drawn, ?empty (the 1-in-30 drawn tape with nobody on it).
import { stage, pointer, loop, governor } from '../kit.js';
import { leaveSite, slowPage } from '../exit.js';

const T0 = -6, T1 = 8, T_TO = -.45, T_EN = .897;
const TAPES = 3, FILM_W = 14, FILM_H = 13, FILM_FPS = 12.5;

// ---- a real tape: two neighbouring frames off the sheet ----
const FILM = `
uniform sampler2D uSheet;
uniform float uA, uB, uMix, uAsp;
vec3 fr(float n){
  vec2 c = vec2(mod(n, ${FILM_W}.), floor(n/${FILM_W}.));
  vec2 k = vec2(min(uAsp*.75, 1.), min(1.3333/uAsp, 1.));      // fill the tube, crop the rest
  vec2 p = clamp(.5 + (uv - .5)*k, vec2(.004), vec2(.996));
  return texture(uSheet, vec2((c.x + p.x)/${FILM_W}., 1. - (c.y + 1. - p.y)/${FILM_H}.)).rgb;
}
void main(){ o = vec4(mix(fr(uA), fr(uB), uMix), 1.); }`;

const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.1)+.125*vn(p*4.1+3.3)+.0625*vn(p*8.2+1.7); }
`;

// ---- what the camcorder saw ----
const SCENE = NOISE + `
uniform float uT, uAsp, uPx, uVis, uTip;
uniform vec4 uJ[6];
uniform vec3 uCam;
const float HOR=1.7, CD=12., XE=.97, TEN=${T_EN};
const vec3 SKIN=vec3(.87,.62,.47);

vec3 far(vec2 P){
  vec3 c = mix(vec3(.82,.91,1.), vec3(.40,.64,.97), smoothstep(1.5,7.,P.y));
  float cl = smoothstep(.45,.72, fbm(vec2(P.x*.2+uT*.012, P.y*.55)+3.));
  c = mix(c, vec3(1.), cl*.85*smoothstep(2.6,4.6,P.y));
  float tt = 2.75 + .9*fbm(vec2(P.x*.55,1.3)) + .45*abs(sin(P.x*1.9 + 2.*vn(vec2(P.x*.7,2.)))) + .22*fbm(vec2(P.x*4.,5.));
  if(P.y < tt){
    float cr = fbm(P*vec2(2.6,3.4) + uT*.03);
    c = mix(vec3(.05,.16,.09), vec3(.36,.5,.2), smoothstep(.25,.7,cr + .25*(P.y - tt + .8)));
    c = mix(c, vec3(.62,.76,.84), .26);
  }
  if(P.x > 1.25){
    if(P.y < 2.19){
      c = vec3(.94,.91,.8);
      float dx = fract(P.x/.62), id = floor(P.x/.62);
      if(P.y < 1.93 && dx > .2 && dx < .8){
        float k = mod(id,4.);
        c = k<.5 ? vec3(.86,.13,.1) : k<1.5 ? vec3(.98,.79,.1) : k<2.5 ? vec3(.1,.36,.82) : vec3(.1,.6,.36);
        c *= .84 + .16*step(.5,fract(P.y*9.));
      }
      if(P.y > 2.09) c = vec3(.36,.31,.29);
      c *= .78 + .22*smoothstep(.77,1.3,P.y);
    }
  } else {
    float ht = 2.0 + .24*fbm(vec2(P.x*2.2,9.));
    if(P.y < ht) c = mix(vec3(.03,.13,.05), vec3(.13,.33,.09), fbm(P*vec2(7.,9.)) + .3*(P.y - ht + .4));
  }
  if(P.y < .80) c = vec3(.87,.85,.79)*(.92+.08*vn(P*vec2(9.,40.)));
  if(P.y < .705) c = vec3(.97,.97,.95);
  { vec2 q = P - vec2(3.35,1.86);
    float can = max(length(q*vec2(1.,1.9)) - .62, -q.y);
    float st = step(.5, fract(atan(q.x, q.y+.4)*2.2));
    float pole = max(abs(q.x)-.012, abs(q.y+.56)-.56);
    c = mix(c, vec3(.92), smoothstep(.01,-.01,pole));
    c = mix(c, mix(vec3(.97),vec3(.9,.14,.1),st), smoothstep(.012,-.012,can)); }
  for(int i=0;i<7;i++){
    float fi = float(i), x = -5.3 + fi*1.63 + 1.1*h1(vec2(fi,3.)), sit = step(.6,h1(vec2(fi,8.)));
    float hg = mix(1.,.6,sit)*(.9+.15*h1(vec2(fi,5.)));
    vec2 q = P - vec2(x + .012*sin(uT*(1.+fi*.3)+fi), .72);
    if(abs(q.x) > .3 || q.y > 1.3) continue;
    float body = max(abs(q.x) - .1*(1.-.35*q.y/hg), abs(q.y-hg*.42) - hg*.42);
    float head = length(q - vec2(0., hg*.93)) - .075;
    vec3 sh = .5+.5*cos(6.283*(h1(vec2(fi,1.))+vec3(0.,.33,.67)));
    c = mix(c, q.y < hg*.42 ? SKIN*.9 : sh, smoothstep(.012,-.012,body));
    c = mix(c, SKIN*.95, smoothstep(.012,-.012,head));
  }
  return c;
}

float ripple(vec2 w){
  float h = .012*sin(w.x*2.3 + uT*1.1 + 1.7*sin(w.y*.9 + uT*.4)) + .008*sin(w.y*3.7 - uT*1.6 + w.x*.8) + .007*(vn(w*2.5+uT*.5)-.5);
  float tau = uT - TEN;
  if(tau > 0.){
    float r = length(w - vec2(XE,CD)), c0 = 1.3*tau, e = (r - c0*.8)/(.5+.55*tau);
    h += .1*exp(-tau*.42)*sin(9.*(r - c0))*exp(-e*e);
  }
  return h;
}

vec3 water(vec2 P){
  float D = CD*HOR/(HOR - P.y);
  vec2 w = vec2(uCam.x + (P.x - uCam.x)*D/CD, D);
  if(w.x < -1.3){
    vec3 c = vec3(.82,.8,.74)*(.9+.1*vn(w*6.));
    vec2 sl = abs(fract(w/1.2)-.5)*1.2;
    c *= 1. - .25*smoothstep(.03,.01,min(sl.x,sl.y));
    c *= 1. - .3*smoothstep(1.3,.2,abs(w.x+2.9))*smoothstep(13.4,12.2,w.y)*smoothstep(10.2,11.,w.y);
    if(w.x > -1.62) c = vec3(.97,.97,.95);
    return c;
  }
  float e = .06, h0 = ripple(w);
  vec2 g = vec2(ripple(w+vec2(e,0.))-h0, ripple(w+vec2(0.,e))-h0)/e;
  vec2 wb = w + g*1.7;
  vec3 c = mix(vec3(.02,.5,.67), vec3(.1,.69,.79), vn(wb*.6));
  vec2 tl = abs(fract(wb/2.5)-.5)*2.5;
  c = mix(c, vec3(0.,.29,.5), smoothstep(.08,.03,min(tl.x,tl.y))*.5);
  c *= 1. - .5*smoothstep(.5,0.,w.x+1.3);
  c += .11*smoothstep(.5,.9, vn(wb*3.+uT*.7)*vn(wb*3.7-uT*.5+4.)*2.3);
  float fr = smoothstep(7.,24.,D); fr = .1 + .72*fr*fr;
  c = mix(c, far(vec2(P.x + g.x*.9, 1.42 - P.y + g.y*2.6)), fr);
  float gl = smoothstep(.8,.96, vn(vec2(w.x*7.+g.x*30., w.y*2.6+uT*2.)))*smoothstep(-.25,.4,g.y*8.+.15);
  c += vec3(1.,.98,.9)*gl*.6;
  float tau = uT - TEN;
  if(tau > 0.){
    float r = length(w - vec2(XE,CD));
    float fo = smoothstep(.5+.38*tau, .1, r)*exp(-tau*.5)*(.55+.45*vn(w*9.+uT));
    c = mix(c, vec3(.93,.98,1.), clamp(fo*1.3,0.,1.));
  }
  return c;
}

float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa - ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
float box(vec2 p, vec2 c, vec2 b){ vec2 d=abs(p-c)-b; return max(d.x,d.y); }

vec4 stand(vec2 P){
  if(P.x > .3 || P.y > 4.2) return vec4(0.);
  float s = clamp((P.x+1.9)/2.02,0.,1.), by = 3. + uTip*s*s;
  float fr = min(box(P, vec2(-3.55,1.47), vec2(.05,1.47)), box(P, vec2(-2.3,1.47), vec2(.05,1.47)));
  fr = min(fr, seg(P, vec2(-3.55,.35), vec2(-2.3,2.6)) - .025);
  fr = min(fr, box(P, vec2(-2.95,2.9), vec2(.75,.05)));
  fr = min(fr, box(P, vec2(-1.9,2.86), vec2(.13,.08)));
  fr = min(fr, seg(P, vec2(-2.3,2.82), vec2(-1.8,2.82)) - .035);
  float rl = min(seg(P, vec2(-4.5,0.), vec2(-4.12,3.95)), seg(P, vec2(-4.12,3.95), vec2(-2.6,3.95)));
  rl = min(rl, min(seg(P, vec2(-2.6,3.95), vec2(-2.6,3.)), seg(P, vec2(-4.2,0.), vec2(-3.9,3.))));
  rl -= .024;
  float rg = 1e3;
  if(P.x < -3.8 && P.y < 3.){ float yy = (fract(P.y/.3)-.5)*.3; float x0 = -4.5 + .38*P.y/3.95, x1 = -4.2 + .3*P.y/3.; rg = max(abs(yy)-.015, max(x0-P.x, P.x-x1)); }
  float bd = box(P, vec2(-1.99, by-.035), vec2(2.11,.035));
  vec3 c = vec3(.66,.72,.77)*(.8 + .2*smoothstep(0.,4.,P.y));
  float a = smoothstep(uPx,-uPx,min(fr,min(rl,rg)));
  float m = smoothstep(uPx,-uPx,bd);
  c = mix(c, mix(vec3(.3,.42,.5), vec3(.82,.93,.95), smoothstep(by-.05,by-.02,P.y)), m);
  return vec4(c, max(a,m));
}

// r.x distance, r.y how much of the sun it catches
vec2 limb(vec2 p, vec2 a, vec2 b, float ra, float rb){
  vec2 pa=p-a, ba=b-a; float h = clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
  vec2 n = pa - ba*h; float r = mix(ra,rb,h), l = length(n);
  return vec2(l - r, .8 + .3*dot(n/max(r,1e-3), vec2(.45,.75)));
}
vec4 diver(vec2 P){
  vec2 hd=uJ[0].xy, nk=uJ[0].zw, sh=uJ[1].xy, hp=uJ[1].zw;
  if(uVis < .5 || distance(P, mix(sh,hp,.5)) > 1.5) return vec4(0.);
  vec3 c = vec3(0.); float A = 0., aa = uPx*1.1; vec2 r;
  #define PART(R, COL) r = R; { float m = smoothstep(aa,-aa,r.x); c = mix(c, (COL)*clamp(r.y,.55,1.15), m); A = max(A,m); }
  PART(limb(P, hp, uJ[5].xy, .078, .055), SKIN*.78)
  PART(limb(P, uJ[5].xy, uJ[5].zw, .052, .036), SKIN*.78)
  PART(limb(P, sh, uJ[3].xy, .046, .04), SKIN*.78)
  PART(limb(P, uJ[3].xy, uJ[3].zw, .04, .034), SKIN*.78)
  PART(limb(P, hp, sh, .115, .125), vec3(.9,.06,.09))
  PART(limb(P, sh, nk, .05, .045), SKIN)
  vec2 hn = normalize(hd - nk);
  PART(limb(P, hd, hd + hn*.02, .105, .1), mix(SKIN, vec3(.96,.96,.92), smoothstep(-.03,.0,dot(P-hd,hn) + .02)))
  PART(limb(P, hp, uJ[4].xy, .082, .058), SKIN)
  PART(limb(P, uJ[4].xy, uJ[4].zw, .054, .037), SKIN)
  PART(limb(P, sh, uJ[2].xy, .048, .042), SKIN)
  PART(limb(P, uJ[2].xy, uJ[2].zw, .041, .035), SKIN)
  return vec4(c, A);
}

void main(){
  vec2 P = vec2(uCam.x + (uv.x-.5)*2.*uCam.z*uAsp, uCam.y + (uv.y-.5)*2.*uCam.z);
  vec3 c = P.y > .68 ? far(P) : water(P);
  float tau = uT - TEN, wet = P.x > -1.3 ? 1. : 0.;
  if(P.y < 0. && wet > 0.){
    vec4 d = diver(vec2(P.x + .05*sin(P.y*21.+uT*5.), -P.y));
    c = mix(c, d.rgb*.7, d.a*.3);
  }
  vec4 s = stand(P); c = mix(c, s.rgb, s.a);
  vec4 d = diver(P);
  d.a *= mix(mix(1.,.16,wet), 1., smoothstep(-.04,.02,P.y));
  c = mix(c, mix(d.rgb, vec3(.1,.5,.6), step(P.y,0.)*.5), d.a);
  if(tau > 0. && tau < 2. && abs(P.x-XE) < 3.2 && P.y < 4.){
    float sp = 0.;
    for(int i=0;i<20;i++){
      float fi = float(i); vec4 h = vec4(h1(vec2(fi,1.)), h1(vec2(fi,2.)), h1(vec2(fi,3.)), h1(vec2(fi,4.)));
      vec2 v0 = vec2((h.x-.5)*3.4, 3.2+4.6*h.y)*(.45+.55*h.z);
      vec2 pp = vec2(XE,0.) + v0*tau - vec2(0.,4.9*tau*tau);
      float r = (.08+.13*h.w)*(1.-tau*.4);
      if(pp.y > 0.) sp += smoothstep(r, r*.25, length(P-pp));
    }
    float hc = 3.1*sin(3.1416*clamp(tau/.95,0.,1.)), wc = .16 + .4*tau;
    sp += smoothstep(wc, wc*.3, abs(P.x-XE))*step(0.,P.y)*smoothstep(hc, hc*.4, P.y)*(.8+.6*vn(P*vec2(9.,5.)-vec2(0.,uT*9.)))*step(.01,hc);
    c = mix(c, vec3(.96,.99,1.), clamp(sp,0.,1.)*.95);
  }
  c = c*1.07 + .02;
  c *= 1. - .3*pow(length(uv-.5)*1.25, 3.);
  vec2 gq = (uv - vec2(.6,.085))/vec2(.33,.05);
  if(gq.x > 0. && gq.x < 1. && gq.y > 0. && gq.y < 1.){
    float gi = floor(gq.x*9.); vec2 f = vec2(fract(gq.x*9.), gq.y);
    if(gi != 2. && gi != 5. && f.x < .8) c = mix(c, vec3(1.,1.,.94), step(.42, h1(floor(vec2(f.x/.8*3., f.y*5.)) + gi*7.3 + 11.))*.92);
  }
  o = vec4(c,1.);
}`;

// ---- what the tape gave back ----
// Snow as a tube shows it: every scan line its own run of soft dashes, nothing square about it.
const SNOW = `
float sn1(float u, float k){ float i = floor(u), f = fract(u); f = f*f*(3.-2.*f); return mix(h1(vec2(i,k)), h1(vec2(i+1.,k)), f); }
float araw(float x, float line, float f, float asp){
  float k = line*1.37 + f*7.13, r = h1(vec2(line, f*3.1));
  float u = x*asp*(150. + 90.*r) + r*311.;
  return .62*sn1(u,k) + .38*sn1(u*.31 + 40., k + 17.);
}
float asnow(float x, float line, float f, float asp){ return smoothstep(.36,.64, araw(x,line,f,asp)); }`;

const TAPE = `
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uF, uSpeed, uWear, uBand, uJit, uSnow, uRoll, uOsd, uReal;
const float L = 288.;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
${SNOW}
vec3 S(vec2 p){ vec3 c = texture(uScene, clamp(p,0.,1.)).rgb;
  return vec3(dot(c,vec3(.299,.587,.114)), dot(c,vec3(-.147,-.289,.436)), dot(c,vec3(.615,-.515,-.1))); }
float osd(vec2 u){
  float g = 0.;
  if(uOsd > .5 && uOsd < 1.5){
    vec2 a = abs(u - vec2(.092,.872)) - vec2(.0075,.03), b = abs(u - vec2(.118,.872)) - vec2(.0075,.03);
    g = step(max(a.x,a.y),0.) + step(max(b.x,b.y),0.);
  } else if(uOsd > 1.5){
    vec2 p = (u - vec2(.085,.872))/vec2(.024,.06);
    if(uOsd > 2.5) p.x = 2. - p.x;
    g = step(0.,p.x)*step(p.x,2.)*step(abs(p.y), (1.-fract(p.x))*.5);
  }
  return min(g,1.);
}
void main(){
  vec2 q = vec2(uv.x, fract(uv.y + uRoll));
  float line = floor(q.y*L + uJit), v = (line + .5 - uJit)/L;
  float sp = abs(uSpeed), sh = smoothstep(.25,1.3,sp), tear = smoothstep(.7,1.,uWear);
  float bw = .03 + .05*uWear;
  float pb = 1. - smoothstep(bw*.12, bw*1.25, abs(v - uBand - .004*sin(uF*1.3)));
  float nb = 1.5 + min(sp,9.)*.45;
  float sb = smoothstep(.2,.12, abs(fract(v*nb - uF*.021*sign(uSpeed) + q.x*.18) - .5));
  float bar = mix(pb, sb, sh);
  bar = max(bar, tear*step(.6, h1(vec2(floor(v*9.), floor(uF*.2)))));
  float hs = step(v, 10./L);
  float r1 = h1(vec2(line, uF)), r2 = h1(vec2(line*1.37+5., uF*1.11+2.));
  float x = q.x + (r1-.5)*(.0012 + .006*uWear)
    + sh*.012*sin(v*9. + uF*.23)
    + exp(-(1.-v)*20.)*.018*sin(uF*.31 + v*50.)*(.25 + uWear + sh)
    + bar*((r2-.5)*.1 + .025)
    + hs*(.02 + .035*(1. - v*L/10.) + .01*r2);
  float d = 1./330.;
  float y = .36*S(vec2(x,v)).x + .22*(S(vec2(x-d,v)).x + S(vec2(x+d,v)).x) + .10*(S(vec2(x-2.*d,v)).x + S(vec2(x+2.*d,v)).x);
  y += .3*(y - S(vec2(x-4.*d,v)).x);
  y = mix(y, S(vec2(x,v)).x, uReal*.65);
  vec2 ch = vec2(0.);
  for(int i=0;i<6;i++){ float fi = float(i); ch += S(vec2(x - .006 - fi/140., v + 1./L)).yz*(1. - fi*.14); }
  ch /= 3.9;
  float mono = smoothstep(.45,.8,uWear)*(.6 + .4*step(.5, h1(vec2(floor(uF*.13),3.))));
  ch *= mix(1.6, 1.2, uReal)*(1.-bar)*(1.-mono)*(1. - .5*sh);
  ch += (vec2(h1(vec2(floor(x*46.), line + uF*7.)), h1(vec2(floor(x*46.)+9., line + uF*5.))) - .5)*(.05 + .12*uWear + .1*sh)*(1.-mono);
  y = (y - .5)*mix(1.14, 1.04, uReal) + mix(.53, .51, uReal);
  float fr = mod(uF,89.), asp = uRes.x/uRes.y, nz = araw(q.x, line, fr, asp);
  float snow = smoothstep(.36,.64,nz);
  y += (h1(vec2(floor(x*uRes.x/1.6), line + uF*17.)) - .5)*(.07 + .12*uWear);
  // a noise band has no edge: it is runs of streaks over the picture, thinning out up and down
  float cov = sn1(q.x*asp*42. + r1*90., line*.73 + fr*3.3);
  float m = (1. - smoothstep(bar*.95 - .1, bar*.95 + .1, cov))*smoothstep(0.,.1,bar);
  y = mix(y, smoothstep(.2,.8,nz)*.86 + .08, max(m, hs*.5));
  float pd = .003 + .07*uWear*uWear + .02*sh;
  if(h1(vec2(line*3.3, uF*1.7)) < pd){
    float x0 = h1(vec2(line, uF*2.3)), len = .03 + .25*h1(vec2(line*7., uF));
    y = mix(y, 1.05, step(x0,q.x)*exp(-(q.x-x0)/len*3.));
  }
  vec3 c = vec3(y + 1.14*ch.y, y - .395*ch.x - .581*ch.y, y + 2.032*ch.x);
  c = mix(c, vec3(snow), uSnow);
  c = mix(c, vec3(0.), osd(uv - vec2(.004,-.006))*.75);
  c = mix(c, vec3(.8,1.,.82), osd(uv));
  o = vec4(clamp(c,0.,1.),1.);
}`;

// ---- what the snow is made of ----
// Strictly two colours. The picture is a grid of snow pixels, one scan line each to begin with;
// every pixel is black or white and nothing else. The ants are drawn on that same grid, in the
// same two colours, each with a one-pixel rim of the other colour so it can be told from the snow.
const ANTS = NOISE + SNOW + `
uniform vec2 uRes;
uniform float uAsp, uS, uTau, uTick, uN, uTw, uOut, uAll, uFr, uAn;
const float TW = 8., C = 19., LP = 18.;
float hi(ivec3 v){
  uvec3 x = uvec3(v); uint h = x.x*1664525u + x.y*22695477u + x.z*1103515245u + 12345u;
  h ^= h>>16; h *= 2246822519u; h ^= h>>13; h *= 3266489917u; h ^= h>>16;
  return float(h)*(1./4294967296.);
}
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa - ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
float ell(vec2 p, vec2 c, vec2 r){ p -= c; return (length(p/r) - 1.)*min(r.x,r.y); }
float ant(vec2 q, float ph, float dead){
  float d = ell(q, vec2(-.27,0.), vec2(.21,.135));
  d = min(d, ell(q, vec2(.03,0.), vec2(.13,.08)));
  d = min(d, ell(q, vec2(.25,0.), vec2(.095,.09)));
  float s = q.y < 0. ? -1. : 1.; vec2 m = vec2(q.x, abs(q.y));
  float l = 1e3;
  for(int i=0;i<3;i++){
    float fi = float(i), tri = i==1 ? -s : s;
    vec2 a = vec2(.1 - .075*fi, .05);
    vec2 f = vec2(.37 - .355*fi + .08*sin(ph)*tri*(1.-dead), i==1 ? .38 : .31);
    f = mix(f, a + vec2(.07 - .06*fi, .1), dead*.62);
    vec2 k = mix(a,f,.42) + vec2(.03 - .03*fi, .08)*(1. - .5*dead);
    l = min(l, min(seg(m,a,k), seg(m,k,f)));
  }
  vec2 a1 = vec2(.42,.15), a2 = vec2(.54, .11 + .04*sin(ph*.7 + s));
  l = min(l, min(seg(m, vec2(.3,.035), a1), seg(m, a1, a2)));
  return min(d, l - .6/LP);
}
float field(vec2 id, float fl){ return clamp(.5 + 1.35*(vn(id*.11 + fl*9.) - .5), .03, .97); }
void main(){
  vec2 P = (uv - .5)*vec2(uAsp*288., 288.);
  vec2 G = floor(P/uS), Gc = G + .5;
  ivec2 gi = ivec2(G);
  // the snow: each pixel turns over in its own time; where the white ants have won it stays white
  float pf = hi(ivec3(gi, 7));
  float won = smoothstep(-1., 5., uTw - field(Gc/C, 0.)*TW);
  // (as the ants come out of it the snow settles towards an even grain, so they can be seen)
  float rnd = hi(ivec3(gi, int(floor(uTick*(.6 + .8*pf) + pf*37.))));
  float even = mod(G.x + G.y, 2.);
  float bit = mix(even, step(.5, fract(rnd*7.31)), step(rnd, mix(.34, 1., uN)));
  float col = max(bit, step(fract(rnd*3.17), max(won, uAll)));
  if(uN < 1. && hi(ivec3(gi, 1000 + int(uFr))) >= uN){
    for(int l=0;l<2;l++){
      float fl = float(l);
      vec2 cl = Gc/C + fl*vec2(.5,.37), b = floor(cl);
      for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
        vec2 id = b + vec2(float(i),float(j));
        vec4 h = vec4(h1(id+fl*17.), h1(id*1.3+3.1+fl), h1(id*.7+9.7-fl), h1(id*1.9+5.3));
        bool white = h.x < .5;
        float age = white ? -1e3 : uTw - clamp(field(id, fl) + (h.w-.5)*.16, .03, .97)*TW;
        bool black = !white && age < 1.8;
        float born = white ? 1. : smoothstep(1.8,3.,age);
        if(!black && born <= 0.) continue;
        float dead = black ? smoothstep(0.,.35,age) : 0.;
        float tau = (uTau - (black ? max(age,0.) : 0.))*(.8+.7*h.y) + h.z*61.;
        vec4 w = 1.1 + .9*fract(h*vec4(7.1,13.3,5.7,9.1));
        vec4 th = vec4(tau*w.x + h.x*40., tau*w.y*1.7 + h.y*50., tau*w.z + h.z*30., tau*w.w*1.3 + h.w*20.);
        vec2 off = vec2(sin(th.x) + .6*sin(th.y), cos(th.z) + .6*sin(th.w))*.3;
        vec2 pc = floor((id + .5 + off - fl*vec2(.5,.37))*C) + .5;
        if(black && age > -1.2 && age < .5) pc += floor(vec2(sin(uTw*47.+h.x*9.), cos(uTw*39.+h.y*9.))*1.4 + .5);
        vec2 r = Gc - pc;
        if(dot(r,r) > LP*LP*.4) continue;
        vec2 vel = vec2(w.x*cos(th.x) + 1.02*w.y*cos(th.y), -w.z*sin(th.z) + .78*w.w*cos(th.w));
        float an = floor(atan(vel.y,vel.x)/.3927 + .5)*.3927, cs = cos(an), sn = sin(an);
        vec2 q = vec2(cs*r.x + sn*r.y, -sn*r.x + cs*r.y)/LP;
        float d = ant(q, floor(tau*9./1.5708)*1.5708, dead);
        if(d >= 1./LP) continue;
        // a pixel of this ant; dying ants crumble pixel by pixel, new ones fill in the same way
        float grain = hi(ivec3(ivec2(r + 64.), int(h.z*4096.) + l));
        if(black ? grain < smoothstep(.3,1.8,age) : grain > born) continue;
        float team = black ? 0. : 1.;
        if(d < 0.) col = team;
        else if(hi(ivec3(gi, 5)) < uOut) col = 1. - team;
      }
    }
  }
  // at first it is still the tube's own snow; it sets into pixels a few at a time
  if(uAn > 0. && hi(ivec3(gi, 9)) < uAn) col = asnow(uv.x, floor(uv.y*288.), mod(uFr,89.), uAsp);
  o = vec4(vec3(col),1.);
}`;

// ---- the television ----
const CRT = `
uniform sampler2D uSig;
uniform vec2 uRes, uTube;
uniform vec3 uGlow;
uniform float uFlood, uScan, uT;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rbox(vec2 p, vec2 b, float r){ vec2 d=abs(p)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
void main(){
  vec2 q = (gl_FragCoord.xy - .5*uRes)/uTube;
  vec2 cq = q + q*vec2(q.y*q.y*.05, q.x*q.x*.06);
  float d = rbox(cq*uTube, uTube, uTube.y*.075);
  vec3 c;
  if(d < 0.){
    vec2 t = cq*.492 + .5;
    vec3 s = texture(uSig, t).rgb, hl = vec3(0.);
    for(int i=0;i<6;i++){ float a = float(i)*1.047 + .3; hl += texture(uSig, t + vec2(cos(a),sin(a))*vec2(.014,.018)).rgb; }
    s = s*.88 + hl/6.*.2;
    s = pow(s, vec3(1.12));
    float sc = .5 + .5*cos(6.2832*t.y*288.);
    s *= mix(1., .7 + .42*sc, uScan*smoothstep(2.2,3.2,2.*uTube.y/288.));
    float m = mod(gl_FragCoord.x, 3.);
    vec3 mk = m < 1. ? vec3(1.12,.94,.94) : m < 2. ? vec3(.94,1.12,.94) : vec3(.94,.94,1.12);
    s *= mix(vec3(1.), mk, smoothstep(700.,1100.,uTube.x*2.));
    s *= 1. - .28*pow(dot(q,q)*.5, 1.5);
    s += .018;
    vec2 g = q - vec2(-.45,.5); s += .05*exp(-dot(g,g)*5.);
    vec2 wq = (q - vec2(.55,.45))/vec2(.16,.24); s += .016*smoothstep(1.,.9,max(abs(wq.x),abs(wq.y)));
    s *= .4 + .6*smoothstep(0., -uTube.y*.03, d);
    c = s;
  } else {
    float e = d/uTube.y;
    c = mix(vec3(.03,.03,.034), vec3(.006), smoothstep(.06,.1,e));
    c += uGlow*(.1*exp(-e*14.) + .035*exp(-e*2.2));
  }
  c = mix(c, vec3(1.), uFlood);
  c += (h1(gl_FragCoord.xy + uT) - .5)/255.;
  o = vec4(c,1.);
}`;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// ---- the dive ----
const LEN = { torso: .5, head: .2, thigh: .44, shin: .47, uarm: .29, farm: .31 };
//            t     x    hop  hf1   kf1  hf2  kf2   sf   ef  lean
const KEYS = [
  [-2.1, -.75, 0, 0, 0, 0, 0, .15, .1, .03],
  [-1.83, -.47, .33, 1.35, 1.5, 0, .1, 2.9, .1, .03],
  [-1.55, -.16, 0, .1, .15, .1, .15, 2.5, .2, .05],
  [-1.0, -.12, 0, .8, 1.35, .8, 1.35, -.5, .3, .35],
  [T_TO, -.04, 0, 0, 0, 0, 0, 2.95, .05, .06],
];
function boardTip(t) {
  if (t < -2.1) return -.05 * sm(-5.2, -2.1, t);
  if (t < -1.55) return -.05 * (1 - sm(-2.1, -1.95, t));
  if (t < T_TO) return -.4 * Math.pow(Math.sin(Math.PI * (t + 1.55) / 1.1), 1.2);
  const d = t - T_TO;
  return .17 * Math.exp(-d) * Math.sin(d * 2 * Math.PI * 2.3);
}
// joints with the hip at the origin, x forward, y up; angles as a coach would give them
function figure(a) {
  const dir = (g, l) => [Math.sin(g) * l, Math.cos(g) * l], add = (p, v) => [p[0] + v[0], p[1] + v[1]];
  const sh = dir(a.lean, LEN.torso), nk = add(sh, dir(a.lean + a.nod, .08)), hd = add(sh, dir(a.lean + a.nod, LEN.head));
  const leg = (hf, kf) => { const g = Math.PI - hf + a.lean, kn = dir(g, LEN.thigh); return [kn, add(kn, dir(g + kf, LEN.shin))]; };
  const arm = (sf, ef) => { const g = Math.PI - sf + a.lean, el = add(sh, dir(g, LEN.uarm)); return [el, add(el, dir(g - ef, LEN.farm))]; };
  const [kn1, ft1] = leg(a.hf1, a.kf1), [kn2, ft2] = leg(a.hf2, a.kf2), [el1, ha1] = arm(a.sf1, a.ef), [el2, ha2] = arm(a.sf2, a.ef);
  return [hd, nk, sh, [0, 0], el1, ha1, el2, ha2, kn1, ft1, kn2, ft2];
}
function pose(t, out) {
  const tip = boardTip(t);
  let pts, tx, ty, th = 0, cx = 0, cy = 0;
  if (t < T_TO) {
    let a, x, hop = 0;
    if (t < -2.1) {
      const u = clamp((t + 5.2) / 3.1, 0, 1), psi = u * 3 * Math.PI, env = sm(0, .08, u) * (1 - sm(.92, 1, u)), s = Math.sin(psi) * env;
      x = -2.7 + 1.95 * u;
      a = { lean: .03, nod: 0, hf1: .35 * s, hf2: -.35 * s, kf1: .6 * Math.max(0, Math.sin(psi - 2)) * env, kf2: .6 * Math.max(0, Math.sin(psi - 2 + Math.PI)) * env, sf1: .15 - .25 * s, sf2: .15 + .25 * s, ef: .1 };
    } else {
      let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
      const A = KEYS[i], B = KEYS[i + 1], k = sm(A[0], B[0], t), v = n => mix(A[n], B[n], k);
      x = v(1); hop = Math.sin(Math.PI * clamp((t + 2.1) / .55, 0, 1)) * .33 * (t < -1.55 ? 1 : 0);
      a = { lean: v(9), nod: 0, hf1: v(3), kf1: v(4), hf2: v(5), kf2: v(6), sf1: v(7), sf2: v(7) - .12, ef: v(8) };
    }
    pts = figure(a);
    const s = clamp((x + 1.9) / 2.02, 0, 1);
    tx = x; ty = 3 + tip * s * s + hop - Math.min(pts[9][1], pts[11][1]) + .03;
  } else {
    const u = Math.min(1, (t - T_TO) / (T_EN - T_TO)), k = sm(-.42, -.2, t) * (1 - sm(.42, .72, t));
    th = 3 * Math.PI * (u - .55 * Math.sin(2 * Math.PI * u) / (2 * Math.PI));
    const sf = mix(mix(2.95, 3.1, sm(.5, .8, t)), .3, k);
    pts = figure({ lean: .06 + .36 * k, nod: .5 * k, hf1: 2.25 * k, kf1: 2.35 * k, hf2: 2.25 * k + .07, kf2: 2.35 * k, sf1: sf, sf2: sf - .1, ef: .05 + 1.25 * k });
    cx = .2 * k; cy = .2 - .06 * k;
    tx = .3 + .75 * t; ty = 5.1 - 4.905 * t * t;
  }
  const c = Math.cos(th), s = Math.sin(th);
  for (let i = 0; i < 12; i++) {
    const x = pts[i][0] - cx, y = pts[i][1] - cy;
    out[i * 2] = tx + x * c + y * s; out[i * 2 + 1] = ty - x * s + y * c;
  }
  return tip;
}

// whoever is holding the camera follows the dive down, a little late
function camera(t, ta) {
  const late = t - .16, fall = late > 0 ? 5.1 - 4.905 * late * late - 1.45 : 9;
  const y = Math.max(1.45, Math.min(3.3 + .15 * sm(-1.2, 0, t), fall)) + .6 * sm(2.5, 6, t);
  const x = mix(.75, .15, sm(.82, 1.5, ta)) + .25 * sm(-.4, 1, t);
  return [x + .04 * (Math.sin(t * 1.31) + .5 * Math.sin(t * 2.9 + 1)), y + .035 * (Math.cos(t * 1.13) + .5 * Math.sin(t * 3.3)), 3.1];
}

function sheet(q) {
  if (q.has('drawn')) return Promise.resolve(null);
  return new Promise(done => {
    const im = new Image();
    im.onload = () => done(im); im.onerror = () => done(null);
    let n = +q.get('tape'), last = 0;
    try { last = +localStorage.getItem('tape1'); } catch (e) {}
    if (!(n >= 1 && n <= TAPES)) do n = 1 + Math.floor(Math.random() * TAPES); while (TAPES > 1 && n === last);
    try { localStorage.setItem('tape1', n); } catch (e) {}
    im.src = new URL(`./pause${n}.jpg`, import.meta.url).href;
  });
}

export async function mount(host, ctx) {
  const img = await sheet(ctx.params);
  const s = stage(host, { scale: 1, maxPx: ctx.small ? 1700 : 2600 });
  if (!s) return null;
  const { glx } = s, q = ctx.params;
  let pScene, pFilm, pTape, pAnts, pCrt;
  try { pScene = glx.program(SCENE); pFilm = glx.program(FILM); pTape = glx.program(TAPE); pAnts = glx.program(ANTS); pCrt = glx.program(CRT); }
  catch (e) { console.error(e); s.canvas.remove(); s.lose(); return null; }
  const ac = new AbortController(), ptr = pointer(ac.signal);
  const R = Math.random, joints = new Float32Array(24), wear = new Float32Array(Math.ceil((T1 - T0) / .1) + 2);
  const empty = q.has('empty') || R() < 1 / 30;
  let film = null;
  const gl = glx.gl;
  if (img && Math.max(img.width, img.height) <= gl.getParameter(gl.MAX_TEXTURE_SIZE)) {
    film = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, film);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  const room = film ? [.62, .53, .42] : [.4, .58, .64];
  let scene, sig, ta, tube, lines = ctx.small ? 576 : 768;
  const slow = governor();

  function layout() {
    ta = clamp(s.aspect * .98, .82, 1.5);
    const th = Math.min(s.h * .485, s.w * .485 / ta);
    tube = [th * ta, th];
    const sh = Math.round(Math.min(lines, th * 2));
    glx.free(scene); glx.free(sig);
    scene = glx.target(Math.round(432 * ta), 432);
    sig = glx.target(Math.round(sh * ta), sh);
  }
  layout();

  let mode, pos, vel, speed, travel, band, osd, osdT, mT, tau, tick = 0, frame = 0, lastF = 0, shut = false, a;
  const glow = room.slice();
  let page = null, left = false;
  function reset() {
    mode = 'tape'; pos = q.has('at') ? clamp(+q.get('at'), T0 + .5, T1 - .5) : 0;
    vel = speed = travel = mT = tau = a = 0; band = .34; osd = 1; osdT = 4.5; lastF = Math.round(pos * 50);
    wear.fill(q.has('wear') ? +q.get('wear') : 0);
    const b = Math.round((pos - T0) / .1);
    for (let i = -3; i <= 3; i++) wear[b + i] += .1 * (1 - Math.abs(i) / 4);     // it was already paused when you came in
    if (q.has('snow')) { mode = 'break'; }
    if (q.has('ants')) { mode = 'ants'; a = +q.get('ants'); }
  }
  reset();

  const stop = loop((t, dt, raw) => {
    ptr.tick(dt);
    if (slow(raw) && lines > 300) { lines = Math.round(lines * .78); layout(); }
    else if (s.fit()) layout();
    frame++;
    let turn = ptr.wheel; ptr.wheel = 0;
    if (ptr.down) turn += (ptr.dx * innerWidth + ptr.dy * innerHeight) * 3;

    let snow = 0, roll = 0, w = 0, flood = 0, target = room;
    if (mode === 'tape') {
      vel = (vel + turn * .0022) * Math.exp(-dt / .32);
      speed = clamp(vel * (1 + 2.5 * Math.abs(vel)), -9, 9);
      if (Math.abs(speed) < .015) speed = 0;
      const p0 = pos;
      pos += speed * dt; travel += Math.abs(pos - p0);
      const b0 = Math.round((p0 - T0) / .1), b1 = clamp(Math.round((pos - T0) / .1), 1, wear.length - 2);
      for (let b = b0; b !== b1; b += Math.sign(b1 - b0)) wear[clamp(b, 0, wear.length - 1)] += .07;
      wear[b1] += dt * (speed ? .02 : .003);
      w = Math.min(1, (wear[b1 - 1] + 2 * wear[b1] + wear[b1 + 1]) / 4 + Math.max(0, travel - 45) / 25);
      const end = Math.min(pos - T0, T1 - pos);
      snow = sm(.7, 0, end) * .7;
      if (end <= 0 || w >= 1) { mode = 'break'; mT = 0; pos = clamp(pos, T0, T1); }
      const sh = Math.abs(speed) > 1.2;
      if (sh) osd = speed > 0 ? 2 : 3; else if (shut) { osd = 1; osdT = 2.5; }
      shut = sh;
      if (osd === 1 && (osdT -= dt) < 0) osd = 0;
      const f = Math.round(pos * 50);
      if (f !== lastF) { lastF = f; if (!sh) band = .12 + R() * .76; }
    } else if (mode === 'break') {
      mT += dt; speed = 0; osd = 0;
      snow = sm(0, .45, mT); roll = mT * mT * 3; w = 1;
      if (mT > .9) { mode = 'ants'; a = 0; }
    }

    if (mode === 'tape' || mode === 'break') {
      const shown = Math.round(pos * 50) / 50;
      if (film) {
        const fp = clamp((shown - T0) * FILM_FPS, 0, FILM_W * FILM_H - 1), f0 = Math.floor(fp);
        glx.draw(pFilm, { uSheet: film, uA: f0, uB: Math.min(f0 + 1, FILM_W * FILM_H - 1), uMix: sm(.3, .7, fp - f0), uAsp: ta }, scene);
      } else {
        const tip = pose(shown, joints);
        const cam = camera(shown, ta);
        glx.draw(pScene, { uT: shown, uAsp: ta, uPx: 2 * cam[2] / scene.h, uVis: empty || shown > T_EN + .45 ? 0 : 1, uTip: tip, uJ: joints, uCam: cam }, scene);
      }
      glx.draw(pTape, {
        uScene: scene.tex, uRes: [sig.w, sig.h], uF: frame % 4096, uSpeed: speed, uWear: w, uBand: band,
        uJit: ctx.reduce ? 0 : ((frame >> 1) & 1) * .5, uSnow: snow, uRoll: roll, uOsd: osd, uReal: film ? 1 : 0,
      }, sig);
      if (snow > .5) target = [.5, .5, .5];
    } else if (mode === 'ants') {
      a += dt;
      const k2 = sm(21.5, 26, a), kk = sm(4, 10.5, a) * (1 - k2), all = sm(20.5, 22, a);
      tau += dt; tick += dt * Math.exp(mix(Math.log(50), Math.log(2.5), kk));
      flood = sm(26, 27.6, a);
      glx.draw(pAnts, {
        uRes: [sig.w, sig.h], uAsp: ta, uS: Math.exp(Math.log(3) * kk), uTau: tau, uTick: tick, uFr: frame % 512,
        uN: 1 - sm(.15, .55, kk), uTw: a - 9.5, uOut: 1 - sm(22, 24.5, a), uAll: all, uAn: 1 - sm(1, 4.5, a),
      }, sig);
      const g = mix(.5, 1, Math.max(all, sm(9.5, 20, a) * .5));
      target = [g, g, g];
      if (a > 28 && mode === 'ants') {            // all white: a blank page, and something starts to arrive on it
        mode = 'white';
        const u = Math.min(devicePixelRatio || 1, 2);
        page = slowPage(Math.round(innerWidth * u), Math.round(innerHeight * u), u, { white: true });
        host.append(page.canvas);
      }
    } else if (mode === 'white' && page) {
      page.tick(dt);
      if (page.done && !left) {
        left = true;
        if (!leaveSite(q)) { page.canvas.remove(); page = null; left = false; reset(); }
      }
    }
    for (let i = 0; i < 3; i++) glow[i] += (target[i] - glow[i]) * Math.min(1, dt * 3);
    glx.draw(pCrt, { uSig: sig.tex, uRes: [s.w, s.h], uTube: tube, uGlow: glow, uFlood: mode === 'white' ? 1 : flood, uScan: 1, uT: frame % 977 });
  });

  return {
    canvas: s.canvas,
    busy: () => mode !== 'tape',      // once the tape has gone, the snow gets to finish
    dispose() { stop(); ac.abort(); if (page) page.canvas.remove(); s.lose(); },
  };
}

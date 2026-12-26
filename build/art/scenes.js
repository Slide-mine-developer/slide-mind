/* Сцены шаблонов. Виды: cover обложка, panel вертикальная картинка рядом с текстом, strip полоса под заголовком,
 * loud фон для цитаты и большой цифры, end последний слайд. Слева на cover/loud/end остаётся место под текст.
 * sc: [цвет, сила, откуда, докуда] подложка под текст слева. */
const WIDE = [1920, 1080], TALL = [800, 1250], STRIP = [2000, 300];
const S = module.exports = {};

// ---------- Ясность: синяя студия, стекло и белый пластик ----------
S.clear = { glsl: `
#define SUN vec3(-.55,.9,.45)
#define SUNR .16
#define SUNC vec3(1.3,1.2,1.1)
vec3 env(vec3 d){ float k=smoothstep(-.2,.9,d.y); vec3 c=mix(hx(0x2450DE),hx(0xA9C1FF),k)*.95; c+=vec3(2.6)*smoothstep(.86,.95,dot(d,normalize(vec3(.3,.85,.5)))); c+=vec3(1.8)*smoothstep(.12,.05,abs(d.x+.75))*step(0.,d.y)*step(0.,d.z); return c; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.);
  float fl=p.y+1.,bk=p.z+5.5; U(smin(fl,bk,3.),1.);
  for(int i=0;i<5;i++){ float f=float(i); float h=.42+.3*f+.05*sin(f*2.3); vec3 q=p-vec3(-1.9+f*.92,-1.+h,-.6-.12*f); float d=sdBox(q,vec3(.36,h,.36),.09); if(i==1||i==3){ if(!gSh) U(d,3.) } else U(d,i==4?5.:(i==2?2.:4.)) }
  U(sdTor((p-vec3(-1.05,-.62,1.25)).xzy,.3,.095),5.)
  if(!gSh) U(length(p-vec3(1.15,-.5,1.3))-.5,3.)
  U(length(p-vec3(.2,-.78,1.55))-.22,2.) U(length(p-vec3(2.45,-.72,1.1))-.28,4.)
  vec3 q=p-vec3(-.95,1.25,-.2); q.xy*=rot(.35); q.yz*=rot(.5); U(sdTor(q,.42,.14),2.)
  U(sdCyl(p-vec3(-2.25,-.88,.95),.44,.12,.04),4.) U(sdCyl(p-vec3(-2.25,-.64,.95),.44,.12,.04),2.)
  vec3 c=p-vec3(.55,1.95,-.6); c.xz*=rot(.6); c.xy*=rot(.5); if(!gSh) U(sdBox(c,vec3(.33),.08),3.)
  U(length(p-vec3(2.75,2.05,-1.2))-.24,2.) U(length(p-vec3(3.1,.6,-.6))-.16,5.)
  return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return plastic(hx(0x3160EC),.5); if(id<2.5) return plastic(vec3(.84,.86,.92),.2); if(id<3.5) return glass(vec3(.55,.25,.03)*.5,0.); if(id<4.5) return plastic(hx(0x5C8BFF),.14); return plastic(hx(0xFFB836),.16); }
`, all: { fov: 26, ap: 0.04, sat: 0.96, ex: 0.92, sc: ['1F50DC', 0.8, 0.25, 0.75] }, views: {
  cover: { size: WIDE, cp: [-1.2, 1.5, 11.5], ct: [0.2, 0.42, 0], sh: [0.98, 0], foc: 11 },
  panel: { size: TALL, cp: [3.2, 2.2, 8.6], ct: [0.2, 0.5, 0], fov: 34, sc: null },
  strip: { size: STRIP, cp: [0, 2.2, 9], ct: [0.2, 0.0, 0], sh: [3.2, 0], fov: 14 },
  loud: { size: WIDE, cp: [-4.5, 0.8, 8.5], ct: [0.4, 0.4, 0], sh: [1.2, -0.05], fov: 34 },
  end: { size: WIDE, cp: [4.6, 3.6, 9], ct: [0.2, 0, 0], sh: [1.02, 0], fov: 30 },
} };

// ---------- Плакат: терракотовая архитектура с жёстким солнцем ----------
S.poster = { glsl: `
#define SUN vec3(-.75,.85,.62)
#define SUNR .012
#define SUNC vec3(2.1,1.85,1.55)
vec3 env(vec3 d){ return mix(hx(0xF08A5C),hx(0xDDE6F2),smoothstep(-.2,.8,d.y))*.55; }
float archd(vec3 p,float w,float h,float dz){ float b=sdBox(p-vec3(0,h,0),vec3(w,h,dz),.015); vec2 q=p.xy-vec2(0,h); float o=max(abs(q.x)-w*.6,q.y); o=min(o,length(q)-w*.6); return max(b,-o); }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(p.y,1.) U(p.z+3.2,1.)
  U(archd(p-vec3(-.1,0,-1.9),.95,1.45,.45),2.) U(archd(p-vec3(1.75,0,-1.2),.72,1.05,.4),3.)
  U(archd(p-vec3(-1.95,0,-2.5),.62,1.75,.3),3.)
  for(int i=0;i<7;i++){ float f=float(i); U(sdBox(p-vec3(3.45,.11*f+.055,1.2-.36*f),vec3(.7,.11*f+.055,.18),.004),4.) }
  U(sdCyl(p-vec3(.35,.55,.55),.42,.55,.02),5.) U(length(p-vec3(.35,1.5,.55))-.4,6.)
  U(sdCyl(p-vec3(-1.35,.28,.2),.5,.28,.02),3.) { vec3 q=p-vec3(-1.35,.56,.2); U(max(length(q)-.44,-q.y),6.) }
  { vec3 q=p-vec3(1.6,.32,1.25); q.xz*=rot(.4); U(sdBox(q,vec3(.32),.015),7.) vec3 k=q-vec3(0,.32,0); float cn=max(dot(vec2(length(k.xz),k.y),normalize(vec2(.62,.36)))-.17,-k.y); U(cn*.9,6.) }
  { vec3 q=p-vec3(-2.6,1.05,-.9); U(sdCyl(q,.2,1.05,.01),2.) U(length(q-vec3(0,1.3,0))-.27,5.) }
  U(length(p-vec3(2.45,.2,2.0))-.2,5.) U(length(p-vec3(-.35,.16,1.7))-.16,7.)
  U(length(p-vec3(3.45,1.02+.54,-.9))-.3,6.) { vec3 q=(p-vec3(1.75,2.1,-1.2)).xzy; U(max(sdTor(q,.42,.12),-(p.y-2.1)),6.) }
  return r; }
M mat(float id,vec3 p,vec3 n){ vec3 c=hx(0xE8562E); if(id>1.5) c=hx(0xF07F50); if(id>2.5) c=hx(0xD2451F); if(id>3.5) c=hx(0xF7B794); if(id>4.5) c=hx(0x3A1B14); if(id>5.5) c=hx(0xF6E7D8); if(id>6.5) c=hx(0xF2B441); return M(c,.6,0.,.3,0.,vec3(0),vec3(0)); }
`, all: { fov: 24, sat: 0.98, bl: 0.05 }, views: {
  cover: { size: WIDE, cp: [-3.5, 3.7, 13], ct: [0.7, 1.25, 0], sh: [1.3, -0.26] },
  panel: { size: TALL, cp: [-4, 3.6, 10], ct: [0.9, 1.3, 0], fov: 25 },
  strip: { size: STRIP, cp: [-3, 2.6, 12], ct: [0.8, 0.9, 0], sh: [3, 0], fov: 11 },
  loud: { size: WIDE, cp: [5.5, 4.4, 11], ct: [0.4, 1.1, 0], sh: [1.2, -0.1], fov: 28 },
  end: { size: WIDE, cp: [-7, 5.2, 9.5], ct: [0.8, 0.8, 0], sh: [1.35, -0.1], fov: 27 },
} };

// ---------- Тушь: жидкий хром в чёрной студии ----------
S.ink = { glsl: `
#define SUN vec3(.3,1.,.3)
#define SUNR .1
#define SUNC vec3(.02)
#define STP .8
vec3 env(vec3 d){ vec3 c=vec3(.006); c+=vec3(2.6)*smoothstep(.22,.05,abs(d.y-.55))*smoothstep(.8,.4,abs(d.x)); c+=vec3(1.2,1.35,1.6)*smoothstep(.14,.02,abs(d.x-.72))*smoothstep(.8,.4,abs(d.y)); c+=vec3(1.)*smoothstep(.16,.02,abs(d.x+.8))*smoothstep(.7,.3,abs(d.y-.1)); c+=vec3(.32,.36,.46)*smoothstep(-.4,-.95,d.y); c+=vec3(.12,.12,.14)*smoothstep(.0,.9,d.z); return c; }
vec2 map(vec3 p){ vec3 q=p; q.xy*=rot(.35); float d=1e9; for(int i=0;i<9;i++){ float f=float(i)+uV*3.7; vec3 c=vec3(1.3*sin(f*1.7+.4),1.1*cos(f*2.3+1.),.75*sin(f*3.1)); d=smin(d,length(q-c)-(.36+.3*h11(f+3.)),.85); }
  d+=.03*sin(q.x*4.+q.y*3.)*sin(q.y*4.3-q.z*3.); vec2 r=vec2(d,1.);
  U(length(p-vec3(-2.25,1.35,.6))-.2,1.) U(length(p-vec3(2.45,-1.25,.9))-.27,1.) U(length(p-vec3(-2.1,-1.4,.2))-.13,1.) U(length(p-vec3(1.95,1.95,-.4))-.16,1.)
  return r; }
M mat(float id,vec3 p,vec3 n){ return metal(vec3(.95,.955,.98),.06); }
`, all: { fov: 28, vig: 0.1, bl: 0.14 }, views: {
  cover: { size: WIDE, cp: [0, 0, 10.5], ct: [0, 0, 0], sh: [0.82, 0] },
  panel: { size: TALL, cp: [2.6, 1.0, 8], ct: [0, 0.1, 0], v: 1, fov: 34 },
  strip: { size: STRIP, cp: [0, 0, 9], ct: [0, 0.1, 0], sh: [4, 0], fov: 9 },
  loud: { size: WIDE, cp: [-3, 1.5, 7], ct: [0, 0, 0], sh: [1.15, 0], v: 2, fov: 30 },
  end: { size: WIDE, cp: [2, -1, 9.5], ct: [0, 0, 0], sh: [0.85, 0.05], v: 3, sc: ['050505', 1, 0.2, 0.42] },
} };

// ---------- Линии: лента из золотых нитей ----------
S.lines = { glsl: `
#define SUN vec3(-.4,.9,.6)
#define SUNR .1
#define SUNC vec3(.5,.45,.35)
#define STP .55
#define STEPS 260
#define BNC 5
vec3 env(vec3 d){ vec3 c=mix(hx(0x071716),hx(0x13403A),smoothstep(-.5,.6,d.y+d.x*.4)); c+=vec3(3.,2.6,2.)*smoothstep(.75,.95,dot(d,normalize(vec3(-.3,.7,.7)))); c+=vec3(1.6,1.3,.9)*smoothstep(.7,.95,dot(d,normalize(vec3(.8,-.1,.6)))); return c; }
float rib(vec3 p,float ph,float w){ float a=.95*sin(p.x*.62+ph)+p.x*.42+ph; p.y-=.55*sin(p.x*.75+ph*1.7); p.z-=.5*cos(p.x*.6+ph); p.yz*=rot(a); float s=.085; float u=clamp(floor(p.y/s+.5),-w,w); return length(vec2(p.y-u*s,p.z-.12*sin(p.y*2.+p.x)))-.014; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(rib(p,.3+uV,13.),1.) U(rib(p-vec3(0,.2,-1.2),2.6+uV,9.),2.)
  U(length(p-vec3(-1.6,1.15,.9))-.2,3.) U(length(p-vec3(1.5,-1.1,1.1))-.28,3.) U(length(p-vec3(2.6,1.5,.2))-.13,3.) U(length(p-vec3(-.4,-1.35,.6))-.1,3.) return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return metal(hx(0xF2CF8E),.22); if(id<2.5) return metal(hx(0xB98A4A),.3); return metal(hx(0xF6D9A2),.07); }
`, all: { fov: 28, vig: 0.4, bl: 0.12 }, views: {
  cover: { size: WIDE, cp: [0, 0.3, 9.5], ct: [0, 0, 0], sh: [0.85, 0], sc: ['0C2422', 0.96, 0.32, 0.62] },
  panel: { size: TALL, cp: [1.8, 1.0, 7.2], ct: [0, 0, 0], fov: 36, v: 0.8 },
  strip: { size: STRIP, cp: [0, 0.3, 9], ct: [0, 0, 0], sh: [2.5, 0], fov: 14, sc: ['0C2422', 0.95, 0.4, 0.75] },
  loud: { size: WIDE, cp: [-3, 1.4, 7], ct: [0.4, 0, 0], sh: [1.0, 0], fov: 32, v: 1.7, sc: ['0C2422', 0.96, 0.3, 0.75] },
  end: { size: WIDE, cp: [1, -1, 9], ct: [0, 0, 0], sh: [0.8, 0], v: 3.1, sc: ['0C2422', 0.96, 0.32, 0.62] },
} };

// ---------- Дюны: закатная пустыня с полированными фигурами ----------
S.dunes = { glsl: `
#define SUN vec3(.62,.3,-.45)
#define SUNR .03
#define SUNC vec3(3.,1.9,1.1)
#define FAR 80.
#define STEPS 420
#define STP .55
#define BNC 4
#define FOG
vec3 env(vec3 d){ float k=clamp(d.y,0.,1.); vec3 c=mix(hx(0xFFC58A),hx(0xF3A37C),smoothstep(0.,.18,k)); c=mix(c,hx(0x9A9BC4),smoothstep(.12,.7,k)); float s=dot(d,normalize(vec3(.12,.115,-1.))); c+=hx(0xFFB36B)*pow(max(s,0.),90.)*.9; c=mix(c,vec3(3.,2.1,1.25),smoothstep(.9968,.9973,s)); return c; }
float fog(vec3 o,vec3 d,float t,out vec3 c){ c=mix(hx(0xFFC58A),hx(0xF3A37C),smoothstep(0.,.18,max(d.y,0.))); if(t>79.9) return 0.; return 1.-exp(-t*.034-t*t*.0011); }
float dn(vec2 p){ p+=vec2(1.3*vn2(p*.22),.9*vn2(p*.17+4.)); float a=vn2(p*vec2(.16,.3)+2.); float r=1.-abs(2.*a-1.); float b=vn2(p*vec2(.33,.55)+9.); float r2=1.-abs(2.*b-1.); return r*r*1.7+r2*r2*.45; }
float H(vec2 p){ return dn(p)-1.35-.35*smoothstep(3.,0.,length(p-vec2(1.,-1.))) + .011*sin(p.x*17.+4.*vn2(p*1.3)+p.y*6.); }
float archd(vec3 p,float R,float w){ vec2 q=p.xy; float d2=q.y>0.?abs(length(q)-R)-w:max(abs(abs(q.x)-R)-w,-q.y-3.); return ext(d2,p.z,.22,.04); }
vec2 map(vec3 p){ vec2 r=vec2((p.y-H(p.xz))*.75,1.);
  { vec3 q=p-vec3(1.3,.55,-2.2); q.xz*=rot(-.35); U(archd(q,1.25,.2),2.) }
  U(length(p-vec3(-.35,H(vec2(-.35,.9))+.36,.9))-.48,3.) U(length(p-vec3(2.5,H(vec2(2.5,1.4))+.2,1.4))-.27,4.) U(sdBox(p-vec3(3.6,.4,-3.4),vec3(.3,2.1,.3),.03),2.) return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return M(mix(hx(0xD8875A),hx(0xEBB07F),vn2(p.xz*2.)),1.,0.,0.,0.,vec3(0),vec3(0)); if(id<2.5) return M(hx(0xC4573A),.6,0.,.3,0.,vec3(0),vec3(0)); if(id<3.5) return metal(hx(0xF7DDB8),.05); return plastic(hx(0x7A2B1E),.12); }
`, all: { fov: 34, vig: 0.15, bl: 0.12, sat: 1.0 }, views: {
  cover: { size: WIDE, cp: [-.6, .75, 8.5], ct: [0.6, .35, 0], sh: [0.62, -0.35], fov: 36 },
  panel: { size: TALL, cp: [-1.5, .8, 6.5], ct: [1.1, .45, -1], fov: 46 },
  strip: { size: STRIP, cp: [-.6, 1.35, 8.5], ct: [0.9, .75, -1], sh: [2.6, 0], fov: 15 },
  loud: { size: WIDE, cp: [3.5, 1.1, 7], ct: [0.6, .3, -1.5], sh: [0.9, -0.3], fov: 38 },
  end: { size: WIDE, cp: [-4, 1.2, 7], ct: [1.0, .2, -1], sh: [0.6, -0.3], fov: 38 },
} };

// ---------- Бирюза: многослойная бумага с глубокими тенями ----------
S.teal = { glsl: `
#define SUN vec3(.62,.65,.8)
#define SUNR .09
#define SUNC vec3(1.9,1.8,1.65)
#define STP .8
#define BNC 5
vec3 env(vec3 d){ return mix(hx(0x8FD4CC),vec3(1.),smoothstep(-.4,.8,d.y))*.62; }
float edge(float y,float k){ return -2.1+k*.62+.42*sin(y*(1.0+.1*sin(k*2.))+k*1.35+uV)+.16*sin(y*2.3+k*2.1+uV*2.); }
vec2 map(vec3 p){ vec2 r=vec2(p.z+2.6,1.); for(int i=0;i<8;i++){ float k=float(i); float d2=(edge(p.y,k)-p.x)*.86; U(ext(d2,p.z-(-2.2+k*.34),.045,.02),2.+k) }
  U(length(p-vec3(-1.75,1.05,-1.45))-.26,11.) U(length(p-vec3(-.15,-.95,-.75))-.2,12.) U(length(p-vec3(1.15,.75,-.1))-.17,11.) U(length(p-vec3(-.95,-.05,-1.25))-.11,12.) U(length(p-vec3(2.2,-1.15,.55))-.24,13.) return r; }
M mat(float id,vec3 p,vec3 n){ vec3 c=hx(0x0B5A57); float k=id-2.; if(id>1.5) c=hx(0x0D6B66); if(k>.5) c=hx(0x128079); if(k>1.5) c=hx(0x2A9D92); if(k>2.5) c=hx(0x5CBFAE); if(k>3.5) c=hx(0x9ADBC9); if(k>4.5) c=hx(0xDDF0DF); if(k>5.5) c=hx(0xFFE0C7); if(k>6.5) c=hx(0xFFB695); if(id>10.5) return metal(hx(0xF3C98E),.12); if(id>11.5) return plastic(vec3(.92),.12); 
  c*=.96+.08*fbm3(p*vec3(30.,30.,8.)); return M(c,.9,0.,.12,0.,vec3(0),vec3(0)); }
`, all: { fov: 26, vig: 0.12, bl: 0.05 }, views: {
  cover: { size: WIDE, cp: [0, 0, 11], ct: [0, 0, -1], sh: [0.92, 0] },
  panel: { size: TALL, cp: [0.4, 0.3, 10], ct: [0.2, 0, -1], fov: 30, v: 1.4 },
  strip: { size: STRIP, cp: [0.6, 0, 8], ct: [0.6, 0, -1], sh: [3.6, 0], fov: 14, v: 2.2 },
  loud: { size: WIDE, cp: [-2.2, 0.4, 9], ct: [0, 0, -1], sh: [0.95, 0], fov: 28, v: 3.1 },
  end: { size: WIDE, cp: [1, 0.6, 11], ct: [0, 0, -1], sh: [0.92, 0], v: 4.6 },
} };

// ---------- Бенто: доска с объёмными плитками ----------
S.bento = { glsl: `
#define SUN vec3(-.5,1.,.35)
#define SUNR .12
#define SUNC vec3(1.7,1.65,1.55)
vec3 env(vec3 d){ return vec3(.78,.8,.88)*mix(.45,1.,smoothstep(-.3,.8,d.y))+vec3(1.6)*smoothstep(.9,.96,dot(d,normalize(vec3(.4,.8,-.4)))); }
float T(vec3 p,vec2 c,vec2 s){ return sdBox(p-vec3(c.x,.16,c.y),vec3(s.x,.16,s.y),.13); }
vec2 map(vec3 p){ vec2 r=vec2(p.y,1.);
  U(T(p,vec2(-1.02,-1.02),vec2(.96,.96)),2.) U(T(p,vec2(1.02,-1.53),vec2(.96,.45)),3.) U(T(p,vec2(1.53,-.0),vec2(.45,.94)),4.) U(T(p,vec2(.51,-.51),vec2(.45,.45)),5.) U(T(p,vec2(.51,.51),vec2(.45,.45)),6.) U(T(p,vec2(-1.02,.51),vec2(.96,.45)),4.) U(T(p,vec2(-1.53,1.53),vec2(.45,.45)),5.) U(T(p,vec2(0,1.53),vec2(.94,.45)),2.) U(T(p,vec2(1.53,1.53),vec2(.45,.45)),3.)
  U(T(p,vec2(-2.55,-.5),vec2(.45,1.47)),6.) U(T(p,vec2(-2.55,1.53),vec2(.45,.45)),4.) U(T(p,vec2(2.55,-1.02),vec2(.45,.96)),5.) U(T(p,vec2(2.55,1.02),vec2(.45,.96)),6.)
  U(length(p-vec3(-1.02,.92,-1.02))-.6,7.) U(sdTor(p-vec3(1.53,.46,-.42),.24,.12),8.) U(sdTor(p-vec3(1.53,.46,.42),.24,.12),7.)
  for(int i=0;i<4;i++){ float f=float(i); U(sdBox(p-vec3(-1.62+f*.4,.32+.12+.11*f,.51),vec3(.13,.12+.11*f,.13),.05),i==3?8.:9.) }
  U(sdCyl(p-vec3(.51,.42,-.51),.26,.1,.04),9.) U(sdCyl(p-vec3(.51,.6,-.51),.19,.09,.04),8.) U(length(p-vec3(.51,.82,-.51))-.14,7.)
  { vec3 q=p-vec3(.51,.62,.51); q.xz*=rot(.5); U(sdBox(q,vec3(.24),.05),8.) }
  { vec3 q=p-vec3(0,.44,1.53); U(sdCap(q,vec3(-.5,0,0),vec3(.5,0,0),.2),10.) U(length(q-vec3(.48,.08,0))-.2,9.) }
  { float cn=length(vec2(length(p.xz-vec2(-1.53,1.53)),0.)); vec3 q=p-vec3(-1.53,.32,1.53); U(max(dot(vec2(length(q.xz),q.y),normalize(vec2(.62,.3)))-.24,-q.y)-.02,7.) }
  U(length(p-vec3(1.53,.5,1.53))-.22,9.) U(sdCap(p,vec3(.45,.45,-1.53),vec3(1.05,.45,-1.53),.12),8.) U(length(p-vec3(1.55,.47,-1.53))-.18,9.)
  for(int i=0;i<3;i++) U(length(p-vec3(-2.55,.46,-1.4+.85*float(i)))-.2,i==1?8.:7.)
  { vec3 q=p-vec3(2.55,.5,-1.02); q.xy*=rot(.4); U(sdBox(q,vec3(.2),.06),9.) } U(sdCyl(p-vec3(2.55,.44,1.02),.28,.12,.05),7.)
  return r; }
M mat(float id,vec3 p,vec3 n){ vec3 c=hx(0xE4E5EC); if(uV>.5&&id<1.5) c=hx(0x1B1A28); if(id>1.5) c=hx(0xF7F7FA); if(id>2.5) c=hx(0x5242FF); if(id>3.5) c=hx(0xC9C1FF); if(id>4.5) c=hx(0xFFC23A); if(id>5.5) c=hx(0x9FE3C1); if(id>6.5) c=hx(0x4A38F5); if(id>7.5) c=hx(0x1A1A22); if(id>8.5) c=hx(0xFAFAFC); if(id>9.5) c=hx(0x7C6DFF); return plastic(c,id>6.5?.1:.35); }
`, all: { fov: 16, vig: 0.1, sat: 1.04, bl: 0.03, ex: 0.8, con: 1.08 }, views: {
  cover: { size: WIDE, cp: [-9, 13, 13], ct: [0, 0.1, 0], sh: [1.02, 0], fov: 17, sc: ['F1F1F4', 1, 0.38, 0.52] },
  panel: { size: TALL, cp: [7, 12, 11], ct: [0, 0.2, 0], fov: 18 },
  strip: { size: STRIP, cp: [-5, 9, 12], ct: [0, 0.2, 0], sh: [3.4, 0], fov: 7, v: 1, sc: ['15151A', 1, 0.36, 0.62] },
  loud: { size: WIDE, cp: [9, 9, 12], ct: [0, 0.2, 0], sh: [1.1, 0], fov: 18, v: 1, ex: 0.95, sc: ['15151A', 1, 0.3, 0.7] },
  end: { size: WIDE, cp: [2, 17, 9], ct: [0, 0.1, 0], sh: [1.02, 0], fov: 16, sc: ['F1F1F4', 1, 0.38, 0.52] },
} };

// ---------- Дуэт: две переплетённые ленты ----------
S.duet = { glsl: `
#define SUN vec3(-.5,.9,.6)
#define SUNR .14
#define SUNC vec3(1.35,1.25,1.2)
#define STP .6
vec3 env(vec3 d){ vec3 c=mix(hx(0xB79BF5),hx(0xEFE6FF),smoothstep(-.5,.7,d.y))*.85; c+=vec3(2.4,2.2,2.)*smoothstep(.86,.95,dot(d,normalize(vec3(-.35,.75,.55)))); c+=hx(0xFFB37A)*1.6*smoothstep(.8,.95,dot(d,normalize(vec3(.9,.0,.4)))); return c; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(p.z+3.4,1.) vec3 q=p; q.xz*=rot(.35); q.yz*=rot(-.3+uV*.3); q.xy*=rot(uV); q=q.xzy; float a=atan(q.z,q.x); vec2 c=vec2(length(q.xz)-1.32,q.y); c*=rot(a*2.); U(length(c-vec2(.36,0))-.33,2.) U(length(c+vec2(.36,0))-.33,3.)
  U(length(p-vec3(-1.95,1.6,.3))-.3,3.) U(length(p-vec3(2.1,-1.55,.7))-.36,2.) U(length(p-vec3(1.95,1.75,-.5))-.18,4.) U(length(p-vec3(-1.85,-1.6,.8))-.17,4.) if(!gSh) U(length(p-vec3(.0,.0,.3))-.5,5.) return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return plastic(uV>1.&&uV<2.?hx(0x2E1A5C):hx(0xC4ACFA),.6); if(id<2.5) return plastic(hx(0xFF7A2A),.1); if(id<3.5) return plastic(hx(0x6A3BDC),.1); if(id<4.5) return metal(hx(0xF4DCC0),.08); return glass(vec3(.05,.12,.02),0.); }
`, all: { fov: 28, vig: 0.15, sat: 1.0 }, views: {
  cover: { size: WIDE, cp: [0, 0.2, 10.5], ct: [0, 0, 0], sh: [0.8, 0] },
  panel: { size: TALL, cp: [1.6, 1.0, 9.5], ct: [0, 0, 0], fov: 32, v: 0.7 },
  strip: { size: STRIP, cp: [0, 0.6, 9], ct: [0, 0.3, 0], sh: [4, 0], fov: 10 },
  loud: { size: WIDE, cp: [-2, 1.0, 8], ct: [0, 0, 0], sh: [1.12, 0], fov: 32, v: 1.5 },
  end: { size: WIDE, cp: [1, -0.8, 10], ct: [0, 0, 0], sh: [0.8, 0], v: 2.4 },
} };

// ---------- Стекло: рифлёное стекло перед светящимися сферами ----------
S.flute = { glsl: `
#define SUN vec3(.3,.9,.6)
#define SUNR .1
#define SUNC vec3(.05)
#define STP .8
#define BNC 9
vec3 env(vec3 d){ vec3 c=mix(hx(0x021234),hx(0x0B3F9C),smoothstep(-.6,.7,d.y+.4*d.x)); c+=vec3(1.4,1.7,2.)*smoothstep(.9,.97,dot(d,normalize(vec3(-.4,.6,.7)))); return c; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(length(p-vec3(-.75,.35,-2.2))-1.5,1.) U(length(p-vec3(1.55,-.75,-1.7))-1.05,2.) U(length(p-vec3(1.35,1.65,-2.9))-.75,3.) U(length(p-vec3(-1.9,-1.6,-1.5))-.55,3.)
  if(!gSh){ vec3 q=p; q.xz*=rot(uV); float s=.3,w=8.; float x=q.x-s*clamp(floor(q.x/s+.5),-w,w); float c=length(vec2(x,q.z))-.158; c=smin(c,sdBox(q,vec3(s*8.4,9.,.05),.02),.03); U(max(c,abs(q.y)-2.55)*.95,4.) } return r; }
M mat(float id,vec3 p,vec3 n){ if(id>3.5) return glass(vec3(.12,.05,.02),0.); vec3 a,b; if(id<1.5){ a=hx(0x20D3F2); b=hx(0x1237D8);} else if(id<2.5){ a=hx(0xFF9BD2); b=hx(0x5B2BE8);} else { a=hx(0xFFF0C2); b=hx(0x2FA8FF);} float k=smoothstep(-.7,.8,dot(n,normalize(vec3(-.4,.8,.5)))); M m=M(mix(b,a,k)*.5,.6,0.,0.,0.,vec3(0),vec3(0)); m.emit=mix(b*.55,a*1.05,k); return m; }
`, all: { fov: 28, vig: 0.3 }, views: {
  cover: { size: WIDE, cp: [0, 0, 10.5], ct: [0, 0, 0], sh: [0.92, 0], v: 0.12 },
  panel: { size: TALL, cp: [0.5, 0, 9], ct: [0, 0, 0], fov: 31, v: 0.25 },
  strip: { size: STRIP, cp: [0, 0, 9], ct: [0, 0, 0], sh: [2.8, 0], fov: 12, v: 0 },
  loud: { size: WIDE, cp: [-2.5, 0.8, 8.5], ct: [0, 0, 0], sh: [1.05, 0], fov: 32, v: -0.2 },
  end: { size: WIDE, cp: [2, 0.6, 10], ct: [0, 0, 0], sh: [0.92, 0], v: 0.3 },
} };

// ---------- Тетрадь: школьный стол ----------
S.school = { glsl: `
#define SUN vec3(-.6,.85,.55)
#define SUNR .05
#define SUNC vec3(2.1,1.95,1.7)
vec3 env(vec3 d){ return mix(hx(0xFFE9B0),hx(0xE4F0FF),smoothstep(-.1,.7,d.y))*.75+vec3(1.4)*smoothstep(.9,.96,dot(d,normalize(vec3(-.5,.6,.6)))); }
vec2 book(vec3 p,vec3 s,float id){ float c=sdBox(p,s,.02); c=max(c,-sdBox(p-vec3(.05,0,.05),vec3(s.x+.03,s.y-.045,s.z+.03),.0)); float g=sdBox(p-vec3(-.0,0,-.0),vec3(s.x-.05,s.y-.04,s.z-.05),.01); return c<g?vec2(c,id):vec2(g,20.); }
#define UU(v) { vec2 z_=v; if(z_.x<r.x) r=z_; }
vec2 pencil(vec3 p,float l,float id){ float a=abs(p.x)*.866+abs(p.z)*.5; float hx_=max(a,abs(p.z))-.062; float cn=dot(vec2(length(p.xz),p.y-l),normalize(vec2(1.,.28)))-.002; float d=max(max(hx_,cn),-p.y); float t=p.y-l; vec2 q=vec2(d*.9,t>-.07?21.:(t>-.21?22.:id)); return q; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(smin(p.y,p.z+3.6,1.2),1.)
  vec3 q=p-vec3(-.55,.17,-.2); q.xz*=rot(.12); UU(book(q,vec3(1.15,.17,.78),2.)) q=p-vec3(-.5,.49,-.2); q.xz*=rot(-.1); UU(book(q,vec3(1.02,.15,.7),3.)) q=p-vec3(-.58,.78,-.2); q.xz*=rot(.2); UU(book(q,vec3(.9,.14,.64),4.))
  { vec3 a=p-vec3(-.75,1.28,-.15); float w=length(a.xz); a.y+=.12*exp(-w*w*22.)*sign(a.y)*1.; float d=length(a*vec3(1.,1.06,1.))-.36+.03*a.y; U(d*.85,5.) U(sdCap(p,vec3(-.75,1.5,-.15),vec3(-.68,1.78,-.13),.02),6.) vec3 l=p-vec3(-.53,1.72,-.13); l.xy*=rot(.35); U(max(length(l-vec3(0,.12,0))-.2,length(l+vec3(0,.12,0))-.2)*1.+max(abs(l.z)-.02,0.)*.0,7.) }
  { vec3 c=p-vec3(1.35,.0,.35); float o=sdCyl(c-vec3(0,.52,0),.4,.52,.03); o=max(o,-sdCyl(c-vec3(0,.65,0),.34,.55,.02)); U(o,8.)
    vec3 k=c-vec3(-.1,.12,.05); k.xy*=rot(.16); UU(pencil(k,1.75,3.)) k=c-vec3(.12,.12,-.05); k.xy*=rot(-.2); UU(pencil(k,1.6,9.)) k=c-vec3(0,.12,.1); k.yz*=rot(.12); UU(pencil(k,1.9,2.)) k=c-vec3(.02,.12,-.12); k.yz*=rot(-.14); UU(pencil(k,1.5,5.)) }
  { vec3 g=p-vec3(2.75,1.05,-.75); U(length(g)-.62,10.) vec3 h=g; h.xy*=rot(.4); float ar=sdTor(h.xzy,.74,.035); U(max(ar,h.x-.35),11.) U(sdCyl(p-vec3(2.75,.06,-.75),.42,.06,.03),11.) U(sdCap(p,vec3(2.75,.1,-.75),vec3(2.75,.32,-.75),.05),11.) }
  { vec3 k=p-vec3(-.9,.07,1.35); k.xz*=rot(.25); k=k.yxz; k.y+=.8; UU(pencil(k,1.7,9.)) }
  { vec3 k=p-vec3(1.0,.1,1.35); k.xz*=rot(-.3); U(sdBox(k,vec3(.24,.1,.15),.03),k.x>.05?12.:20.) }
  { vec3 k=p-vec3(-2.35,.44,-.1); U(ext(length(k.xy)-.44,k.z,.13,.05),3.) U(ext(length(k.xy)-.36,k.z-.12,.02,.0),20.) U(sdCap(k,vec3(0,0,.15),vec3(0,.24,.15),.018),6.) U(sdCap(k,vec3(0,0,.15),vec3(.16,-.06,.15),.018),5.) U(length(k-vec3(-.26,.46,0))-.13,3.) U(length(k-vec3(.26,.46,0))-.13,3.) }
  return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return plastic(uV>.5?hx(0x2C62DB):hx(0xFFD35C),.6); vec3 c=hx(0x2E63E0); if(id>2.5) c=hx(0xF0554A); if(id>3.5) c=hx(0x35B58B); if(id>4.5) c=hx(0xDE3A33); if(id>5.5) c=hx(0x4A3324); if(id>6.5) c=hx(0x5DB34A); if(id>7.5) c=hx(0xF3F6FC); if(id>8.5) c=hx(0xF7A928); if(id>9.5){ vec3 g=p-vec3(2.75,1.05,-.75); float l=fbm3(g*2.6+5.); c=mix(hx(0x3E8FE8),hx(0x67C06A),smoothstep(.5,.52,l)); } if(id>10.5&&id<11.5) return metal(hx(0xE9C27C),.2); if(id>11.5) c=hx(0xFF8FA5); if(id>19.5) c=hx(0xFBF7EC); if(id>20.5) c=hx(0x2A2A33); if(id>21.5) c=hx(0xEBC79A); return plastic(c,id>19.5?.7:.2); }
`, all: { fov: 26, vig: 0.1, sat: 1.0, bl: 0.05 }, views: {
  cover: { size: WIDE, cp: [-1.5, 2.6, 11], ct: [0.3, 0.95, 0], sh: [1.1, -0.2], fov: 22.5 },
  panel: { size: TALL, cp: [2.4, 2.8, 9], ct: [0.6, 1.0, 0], fov: 29 },
  strip: { size: STRIP, cp: [0, 2.3, 10], ct: [0.3, 0.85, 0], sh: [3, 0], fov: 12 },
  loud: { size: WIDE, cp: [5, 2.6, 8.5], ct: [0.3, 0.9, 0], sh: [1.22, -0.16], fov: 28, v: 1, sc: ['2460CC', 0.85, 0.3, 0.8] },
  end: { size: WIDE, cp: [-4.5, 3.4, 9], ct: [0.3, 0.8, 0], sh: [1.05, -0.18], fov: 29 },
} };

// ---------- Кампус: портик с колоннами на закате ----------
S.campus = { glsl: `
#define SUN vec3(-.8,.55,.62)
#define SUNR .02
#define SUNC vec3(2.7,2.05,1.45)
vec3 env(vec3 d){ return mix(hx(0x96505C),hx(0xC9A4AE),smoothstep(-.2,.8,d.y))*.42; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(p.y,1.) U(p.z+4.2,1.)
  for(int i=0;i<5;i++){ float f=float(i); U(sdBox(p-vec3(0,.07+.14*f,-.9),vec3(2.75-.02*f,.07,1.95-.3*f),.008),2.) }
  { vec3 q=p-vec3(0,.7,.0); float s=.98; float k=clamp(floor(q.x/s+.5),-2.,2.); vec3 c=vec3(q.x-k*s,q.y,q.z); float a=atan(c.z,c.x); float rr=.2-.02*c.y/2.4; float d=max(length(c.xz)-rr-.012*cos(a*14.),abs(c.y-1.2)-1.2); U(d*.8,3.) U(sdBox(c-vec3(0,.05,0),vec3(.27,.05,.27),.01),3.) U(sdBox(c-vec3(0,2.4,0),vec3(.28,.06,.28),.01),3.) U(sdTor(c-vec3(0,.14,0),.2,.05),3.) U(sdTor(c-vec3(0,2.28,0),.19,.04),4.) }
  U(sdBox(p-vec3(0,3.36,-.6),vec3(2.5,.2,.9),.015),2.) U(sdBox(p-vec3(0,3.6,-.6),vec3(2.62,.05,1.),.01),4.)
  { vec3 q=p-vec3(0,3.65,-.6); float t=max(dot(vec2(abs(q.x),q.y),normalize(vec2(.36,1.)))-.0-.86,-q.y); U(ext(t,q.z,.9,.01),2.) float t2=max(dot(vec2(abs(q.x),q.y),normalize(vec2(.36,1.)))-.68,-q.y+.1); U(ext(t2,q.z-.9,.02,.0),5.) U(length(q-vec3(0,.34,.93))-.17,4.) }
  { vec3 q=p-vec3(0,.7,-1.7); float o=sdBox(q-vec3(0,1.3,0),vec3(2.4,1.3,.1),.0); float dd=min(max(abs(q.x)-.5,q.y-1.6),length(q.xy-vec2(0,1.6))-.5); U(max(o,-dd),2.) U(sdBox(q-vec3(0,1.,-.3),vec3(.7,1.2,.02),.0),6.) }
  U(length(p-vec3(-3.35,.45,.9))-.45,4.) U(sdCyl(p-vec3(3.3,.5,.7),.34,.5,.02),3.) U(length(p-vec3(3.3,1.3,.7))-.3,4.) 
  { vec3 q=p-vec3(1.9,.13,1.75); q.xz*=rot(.3); U(sdBox(q,vec3(.5,.13,.36),.02),5.) q=p-vec3(1.85,.37,1.75); q.xz*=rot(-.15); U(sdBox(q,vec3(.44,.11,.32),.02),4.) q=p-vec3(1.9,.57,1.75); q.xz*=rot(.1); U(sdBox(q,vec3(.4,.09,.29),.02),7.) }
  return r; }
M mat(float id,vec3 p,vec3 n){ vec3 c=hx(0x7A2C40); if(id>1.5) c=hx(0x9C5562); if(id>2.5) c=hx(0xDDB3AC); if(id>3.5&&id<4.5) return metal(hx(0xF2C070),.16); if(id>4.5) c=hx(0x5E1428); if(id>5.5){ M m=M(hx(0xFFC36A),1.,0.,0.,0.,vec3(0),vec3(0)); m.emit=hx(0xFFB04E)*1.7; if(id<6.5) return m; c=hx(0xF4E6DC); } return M(c,.6,0.,.25,0.,vec3(0),vec3(0)); }
`, all: { fov: 25, vig: 0.25, sat: 1.0, bl: 0.12 }, views: {
  cover: { size: WIDE, cp: [-5.5, 2.4, 13], ct: [0.1, 2.15, 0], sh: [0.98, -0.08], fov: 27 },
  panel: { size: TALL, cp: [-4.5, 1.5, 9.5], ct: [0.2, 2.35, 0], fov: 34 },
  strip: { size: STRIP, cp: [-4, 2.0, 12], ct: [0, 1.7, 0], sh: [3.3, 0], fov: 11 },
  loud: { size: WIDE, cp: [6, 1.4, 10], ct: [0.2, 2.2, 0], sh: [1.18, -0.05], fov: 33 },
  end: { size: WIDE, cp: [-8, 5.0, 11], ct: [0, 1.9, 0], sh: [0.98, 0], fov: 27 },
} };

// ---------- Грани: ночной город из блоков ----------
S.lattice = { glsl: `
#define SUN vec3(-.6,.8,.25)
#define SUNR .1
#define SUNC vec3(.5,.55,.95)
#define STP .6
#define STEPS 230
#define BNC 5
vec3 env(vec3 d){ return mix(hx(0x0B1233),hx(0x3E4FA8),smoothstep(-.1,.9,d.y))*.7+hx(0xFFB08E)*1.8*smoothstep(.85,.95,dot(d,normalize(vec3(.8,.4,-.45)))); }
float hh(vec2 c){ float h=h21(c+17.+uV*5.); return .15+h*h*1.7*smoothstep(9.,1.5,length(c*.9)); }
vec2 map(vec3 p){ vec2 r=vec2(p.y+.0,1.); float s=.62; vec2 c0=floor(p.xz/s+.5); for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1); vec2 f=sign(p.xz-c0*s); vec2 c=c0+o*f; if(max(abs(c.x),abs(c.y))>8.) continue; float h=hh(c); float t=h21(c*1.7+3.); vec3 q=p-vec3(c.x*s,h,c.y*s); float d=sdBox(q,vec3(.27,h,.27),.035); U(d,t>.9?4.:(t>.78?3.:2.)) if(t>.78&&t<.9) U(sdBox(q-vec3(0,h+.012,0),vec3(.19,.012,.19),.01),5.) if(t<.12) U(length(q-vec3(0,h+.2,0))-.19,6.) } return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return M(hx(0x0D1330),.8,0.,.3,0.,vec3(0),vec3(0)); if(id<2.5) return plastic(hx(0x24307A),.22); if(id<3.5) return plastic(hx(0x141B45),.2); if(id<4.5) return metal(hx(0xFFB59E),.14); if(id<5.5){ M m=mk(vec3(.5)); m.emit=hx(0xFF9E7E)*3.; return m; } return metal(hx(0xF8C9B4),.06); }
`, all: { fov: 20, vig: 0.4, bl: 0.35 }, views: {
  cover: { size: WIDE, cp: [-8, 8.5, 10], ct: [0, 0.4, 0], sh: [0.72, 0], fov: 25, sc: ['0D1330', 0.95, 0.25, 0.68] },
  panel: { size: TALL, cp: [7, 7, 9], ct: [0, 0.6, 0], fov: 24 },
  strip: { size: STRIP, cp: [-6, 5.5, 9], ct: [0, 0.5, 0], sh: [2.6, 0], fov: 9, v: 1, sc: ['0D1330', 0.96, 0.4, 0.75] },
  loud: { size: WIDE, cp: [9, 5, 8], ct: [0, 0.6, 0], sh: [0.95, -0.05], fov: 24, v: 2, sc: ['0D1330', 0.95, 0.4, 0.85] },
  end: { size: WIDE, cp: [-3, 11, 9], ct: [0, 0.4, 0], sh: [0.75, 0], fov: 23, v: 3, sc: ['0D1330', 0.95, 0.25, 0.68] },
} };

// ---------- Газета: бумажная скульптура, чёрное и красное ----------
S.gazette = { glsl: `
#define SUN vec3(-.7,.8,.55)
#define SUNR .018
#define SUNC vec3(2.,1.9,1.75)
#define STP .7
#define STEPS 220
vec3 env(vec3 d){ return mix(vec3(.72,.7,.66),vec3(.86,.9,.97),smoothstep(-.1,.8,d.y))*.7; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(smin(p.y,p.z+3.4,1.6),1.)
  { vec3 q=p-vec3(.55,0,-.5); q.xz*=rot(.3); for(int i=0;i<9;i++){ float f=float(i); float R=.38+f*.19; float zo=.12*sin(f*1.3+uV); vec2 e=q.xy; float d=abs(length(e)-R)-.012; d=max(d,-q.y); vec2 w=vec2(d,abs(q.z-zo)-.62-.05*sin(f*2.)); U(min(max(w.x,w.y),0.)+length(max(w,0.)),i==4?4.:2.) } }
  U(length(p-vec3(.52,.3,.45))-.3,3.) U(sdCyl(p-vec3(-1.75,.75,-.5),.36,.75,.01),4.) U(length(p-vec3(-1.75,1.78,-.5))-.28,2.) U(sdTor((p-vec3(2.75,.62,.2)).xzy,.52,.1),4.)
  { vec3 q=p-vec3(-1.1,.0,.85); q.xz*=rot(-.35); for(int i=0;i<5;i++){ float f=float(i); vec3 k=q-vec3(.03*sin(f*3.),.035+.07*f,0.); k.xz*=rot(.06*sin(f*5.)); U(sdBox(k,vec3(.55,.028,.4),.01),i==4?3.:2.) } } U(length(p-vec3(-1.1,.5,.85))-.13,4.)
  U(sdBox(p-vec3(2.35,.16,1.15),vec3(.16),.01),3.) U(length(p-vec3(1.55,.12,1.45))-.12,4.) return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return M(uV>1.&&uV<2.?vec3(.022):vec3(.83,.815,.78),.8,0.,.1,0.,vec3(0),vec3(0)); if(id<2.5) return M(vec3(.9,.885,.85),.8,0.,.08,0.,vec3(0),vec3(0)); if(id<3.5) return plastic(hx(0xC3131F),.18); return plastic(uV>1.&&uV<2.?vec3(.16):vec3(.02),.16); }
`, all: { fov: 24, vig: 0.1, sat: 1.0, bl: 0.03 }, views: {
  cover: { size: WIDE, cp: [-3, 2.9, 11.5], ct: [0.4, 1.0, 0], sh: [1.0, -0.12], fov: 22 },
  panel: { size: TALL, cp: [3, 2.8, 9], ct: [0.35, 1.0, 0], fov: 28 },
  strip: { size: STRIP, cp: [-2, 2.2, 11], ct: [0.3, 0.8, 0], sh: [3.2, 0], fov: 11 },
  loud: { size: WIDE, cp: [4.5, 3.2, 9.5], ct: [0.3, 0.9, 0], sh: [1.2, -0.1], fov: 29, v: 1.4 },
  end: { size: WIDE, cp: [-6, 4.6, 8.5], ct: [0.3, 0.8, 0], sh: [0.98, 0], fov: 27, v: 2.6 },
} };

// ---------- Орбита: планеты с облаками, кольцом и атмосферой ----------
S.orbit = { glsl: `
#define SUN vec3(-.8,.42,.55)
#define SUNR .02
#define SUNC vec3(2.5,2.3,2.1)
#define FAR 90.
#define BNC 4
vec3 env(vec3 d){ vec3 c=vec3(0); float n=fbm3(d*2.6+3.),m=fbm3(d*5.+n*2.+9.); float band=exp(-pow(dot(d,normalize(vec3(.35,.86,.2)))*2.2+.1,2.)); c+=band*(hx(0x2B2F8F)*pow(n,2.)*.9+hx(0xA0427A)*pow(m,3.5)*1.1+hx(0x2D6BC4)*pow(1.-n,5.)*1.6); c+=hx(0x0A0F2C)*.55;
  for(int k=0;k<3;k++){ float s=70.+60.*float(k); vec3 q=d*s,i=floor(q); float h=h31(i+float(k)*17.); if(h>.985){ vec3 o=vec3(h31(i+3.),h31(i+7.),h31(i+11.))*.6+.2; float r=length(q-i-o); float b=pow(h31(i+19.),4.)*3.+.25; c+=mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h31(i+23.))*b*smoothstep(.16,.0,r)*2.2; } } return c; }
const vec3 A=vec3(0.,0.,0.); const vec3 B=vec3(-3.1,2.35,-.6); const vec3 C=vec3(-2.35,-1.75,2.2);
vec3 ring(vec3 p){ vec3 q=p-A; q.xy*=rot(.36); q.yz*=rot(-.28); return q; }
vec2 map(vec3 p){ vec2 r=vec2(length(p-A)-2.1,1.); U(length(p-B)-.5,2.) U(length(p-C)-.2,3.)
  vec3 q=ring(p); float l=length(q.xz); float d=max(abs(l-3.55)-.72,abs(q.y)-.006); float g=fract(l*3.1); if(d<.02&&h21(vec2(floor(l*26.),3.))*.7+h21(vec2(floor(l*9.),5.))*.5<.42) d=max(d,.012); U(d*.9,4.) return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5){ vec3 q=ring(p); float w=fbm3(q*vec3(1.0,2.6,1.0)*1.3+4.); float b=q.y*2.9+w*1.5+.22*fbm3(q*vec3(5.,9.,5.)); float s=.5+.5*sin(b*2.6); vec3 c=mix(hx(0xE9B27C),hx(0xB55C4C),s*.85); c=mix(c,hx(0xF6DDB8),smoothstep(.5,1.,.5+.5*sin(b*5.1+1.))*.6); c=mix(c,hx(0x6B3550),smoothstep(.55,1.,.5+.5*sin(b*1.3+2.))*.55); float f=pow(1.-max(dot(n,normalize(uCp-p)),0.),3.); M m=M(c,.7,0.,.1,0.,vec3(0),vec3(0)); m.emit=hx(0xFF9A6A)*f*.8*max(0.,dot(n,normalize(SUN))+.25); return m; }
  if(id<2.5){ vec3 q=p-B; float l=fbm3(q*4.2+2.); float cl=smoothstep(.5,.68,fbm3(q*5.+vec3(7.,2.,q.x*2.))); vec3 c=mix(hx(0x0F4FB5),hx(0x3F8F6A),smoothstep(.5,.56,l)); c=mix(c,vec3(.95),cl*.85); float f=pow(1.-max(dot(n,normalize(uCp-p)),0.),2.5); M m=M(c,.4,0.,.5,0.,vec3(0),vec3(0)); m.emit=hx(0x6FC3FF)*f*1.2*max(0.,dot(n,normalize(SUN))+.3); return m; }
  if(id<3.5){ float k=fbm3(p*14.); return M(vec3(.62,.6,.66)*(.45+.8*k),.9,0.,0.,0.,vec3(0),vec3(0)); }
  float l=length(ring(p).xz); vec3 c=mix(hx(0xE8C39A),hx(0x8E6A78),h21(vec2(floor(l*26.),3.)))*(.55+.5*h21(vec2(floor(l*60.),9.))); return M(c,.9,0.,0.,0.,vec3(0),vec3(0)); }
`, all: { fov: 30, vig: 0.2, sat: 1.0 }, views: {
  cover: { size: WIDE, cp: [-2, 1.6, 15], ct: [0, 0, 0], sh: [0.95, 0.02], fov: 32 },
  panel: { size: TALL, cp: [-5, 2.2, 10.5], ct: [-0.7, 0.2, 0], fov: 40 },
  strip: { size: STRIP, cp: [-5, 3, 12], ct: [-1.0, 1.3, 0], sh: [3.4, 0], fov: 10, sc: ['0B0E24', 0.9, 0.3, 0.6] },
  loud: { size: WIDE, cp: [-6, 3.0, 8.5], ct: [0, 0, 0], sh: [1.15, -0.25], fov: 36, sc: ['0B0E24', 0.6, 0.3, 0.75] },
  end: { size: WIDE, cp: [-7, -1.6, 9], ct: [-0.8, 0.4, 0], sh: [0.8, 0.1], fov: 38 },
} };

// ---------- Ботаника: листья, керамика и капли ----------
S.botanic = { glsl: `
#define SUN vec3(-.65,.8,.55)
#define SUNR .05
#define SUNC vec3(2.1,2.,1.7)
#define STP .62
#define STEPS 210
#define BNC 6
vec3 env(vec3 d){ return mix(hx(0xDCE8CC),hx(0xF7FAF0),smoothstep(-.2,.7,d.y))*.78+vec3(1.)*smoothstep(.88,.96,dot(d,normalize(vec3(-.5,.7,.5)))); }
float leaf(vec3 p,float L,float W){ float u=clamp(p.x/L,0.,1.); float w=W*pow(sin(3.14159*pow(u,.75)),.8); p.y+=.22*u*u*L-.35*abs(p.z)*(1.-.5*u)+.008*sin(p.x*60./L*.6-abs(p.z)*30.); float o=max(-p.x,p.x-L); vec2 e=vec2(max(abs(p.z)-w,o),abs(p.y)-.008); return (min(max(e.x,e.y),0.)+length(max(e,0.)))*.75; }
vec2 frond(vec3 p,float L,float sz,float bend,float roll,float id){ p.y+=bend*p.x*p.x; p.yz*=rot(roll); float s=.27; float d=1e9; float k0=floor(p.x/s+.5); for(int i=-1;i<=1;i++){ float k=clamp(k0+float(i)-(p.x>0.?.0:0.),1.,floor(L/s)); vec3 q=p-vec3(k*s,0,0); q.z=abs(q.z); float t=k*s/L; q.xz*=rot(.95-.45*t); d=min(d,leaf(q,sz*(1.05-.55*t)*smoothstep(-.05,.3,t),sz*.3)); } vec3 e=p-vec3(L,0,0); d=min(d,leaf(e,sz*.75,sz*.2)); float st=sdCap(p,vec3(-.6,0,0),vec3(L,0,0),.02)*.8; return d<st?vec2(d,id):vec2(st,5.); }
#define UU(v) { vec2 z_=v; if(z_.x<r.x) r=z_; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(smin(p.y,p.z+3.2,1.4),1.)
  vec3 b=p-vec3(.6,0,-.3);
  { float y=b.y; float R=.36+.2*sin(y*2.1+.4)-.1*smoothstep(.9,1.35,y); float v=max(abs(length(b.xz)-R)-.03,abs(y-.68)-.68); U(v*.75,6.) }
  if(length(p-vec3(.6,2.1,-.3))<2.9){ vec3 q=b-vec3(0,1.2,0); vec3 k=q; k.xz*=rot(.5); k.xy*=rot(-1.0); UU(frond(k,1.75,.86,.12,.9,2.)) k=q; k.xz*=rot(2.5); k.xy*=rot(-.95); UU(frond(k,1.65,.84,.14,-1.0,3.)) k=q; k.xz*=rot(-1.25); k.xy*=rot(-.85); UU(frond(k,1.5,.8,.16,.5,4.)) k=q; k.xz*=rot(1.4); k.xy*=rot(-1.35); UU(frond(k,1.9,.84,.06,1.45,3.)) k=q; k.xz*=rot(3.6); k.xy*=rot(-.6); UU(frond(k,1.4,.76,.2,-.6,2.)) } else U(length(p-vec3(.6,2.1,-.3))-2.7,2.)
  U(sdCyl(p-vec3(-1.05,.22,.5),.55,.22,.03),7.) U(length(p-vec3(-1.05,.72,.5))-.28,8.) if(!gSh) U(length(p-vec3(1.95,.34,.85))-.34,9.) U(sdCyl(p-vec3(2.35,.4,-.6),.36,.4,.03),7.) U(length(p-vec3(-.15,.12,1.25))-.12,8.) return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return plastic(uV>.5?hx(0x1F4F30):hx(0xD3DFBE),.7); if(id<4.5){ vec3 c=id<2.5?hx(0x2F7A40):(id<3.5?hx(0x4E9A4B):hx(0x1F5C36)); c*=.85+.3*vn3(p*7.); return plastic(c,.35); } if(id<5.5) return plastic(hx(0x5B7A3A),.5); if(id<6.5) return plastic(hx(0xF6F3EA),.25); if(id<7.5) return plastic(hx(0xC8D8B4),.5); if(id<8.5) return metal(hx(0xF0CE84),.12); return glass(vec3(.1,.02,.08),0.); }
`, all: { fov: 26, vig: 0.1, bl: 0.04, ex: 0.86 }, views: {
  cover: { size: WIDE, cp: [-1.5, 2.6, 11.5], ct: [0.5, 1.75, 0], sh: [0.78, 0], fov: 24 },
  panel: { size: TALL, cp: [2.5, 2.8, 9.5], ct: [0.55, 1.75, 0], fov: 31 },
  strip: { size: STRIP, cp: [-1, 3, 9], ct: [0.6, 2.2, 0], sh: [3.6, 0], fov: 15 },
  loud: { size: WIDE, cp: [4, 3.2, 8], ct: [0.6, 1.8, 0], sh: [0.95, 0], fov: 32, v: 1 },
  end: { size: WIDE, cp: [-4.5, 3.8, 9.5], ct: [0.4, 1.6, 0], sh: [0.75, 0], fov: 29 },
} };

// ---------- Ретро: дуги семидесятых ----------
S.retro = { glsl: `
#define SUN vec3(-.6,.85,.6)
#define SUNR .04
#define SUNC vec3(2.,1.8,1.5)
vec3 env(vec3 d){ return mix(hx(0xF7D9A8),hx(0xFDF3E0),smoothstep(-.2,.8,d.y))*.72+vec3(1.1)*smoothstep(.9,.96,dot(d,normalize(vec3(-.5,.7,.5)))); }
float arc(vec3 p,float R,float w,float dz){ float d2=p.y>0.?abs(length(p.xy)-R)-w:abs(abs(p.x)-R)-w; return ext(d2,p.z,dz,.035); }
vec2 daisy(vec3 p,float s,float a,float b){ p/=s; float an=atan(p.y,p.x); float k=6.2831853/8.; an=mod(an+k*.5,k)-k*.5; vec3 q=vec3(cos(an)*length(p.xy),sin(an)*length(p.xy),p.z); float pt=(length((q-vec3(.62,0,0))/vec3(.36,.22,.13))-1.)*.13; float c=(length(p-vec3(0,0,.08))-.3); return pt<c?vec2(pt*s,a):vec2(c*s,b); }
#define UU(v) { vec2 z_=v; if(z_.x<r.x) r=z_; }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(smin(p.y,p.z+3.4,1.5),1.)
  { vec3 q=p-vec3(.75,.55,-.9); U(arc(q,2.02,.17,.35),2.) U(arc(q,1.66,.17,.5),3.) U(arc(q,1.3,.17,.65),4.) U(arc(q,.94,.17,.8),5.) U(arc(q,.58,.17,.95),6.) }
  { vec3 q=p-vec3(-1.95,0,.2); U(sdCyl(q-vec3(0,.07,0),.42,.07,.05),7.) U(sdCap(q,vec3(0,.1,0),vec3(0,1.05,0),.17),7.) vec3 k=q-vec3(0,1.12,0); U(max(length(k*vec3(1.,1.18,1.))-.72,-k.y)-.02,4.) }
  U(length(p-vec3(.75,.33,.75))-.33,3.) UU(daisy(p-vec3(-.75,.62,.7),.6,8.,3.)) { vec3 q=p-vec3(2.95,1.75,-.2); q.xz*=rot(-.3); UU(daisy(q,.62,8.,5.)) } { vec3 q=p-vec3(-1.5,2.75,-1.3); q.xz*=rot(.2); UU(daisy(q,.5,8.,3.)) }
  U(length(p-vec3(2.55,.42,.75))-.42,2.) U(length(p-vec3(1.75,.16,1.35))-.16,5.) U(sdCap(p,vec3(-.75,.0,.68),vec3(-.75,.5,.68),.035),2.) U(sdCap(p,vec3(2.95,.0,-.24),vec3(2.95,1.6,-.24),.035),2.)
  return r; }
M mat(float id,vec3 p,vec3 n){ vec3 c=uV>.5?hx(0x14595A):hx(0xF6DDB0); if(id>1.5) c=hx(0x2A9A97); if(id>2.5) c=hx(0xF3AE2B); if(id>3.5) c=hx(0xE8752C); if(id>4.5) c=hx(0xC7402A); if(id>5.5) c=hx(0x6B2A1E); if(id>6.5) c=hx(0xF9EBD2); if(id>7.5) c=hx(0xFDF6E8); return plastic(c,id<1.5?.6:.16); }
`, all: { fov: 25, vig: 0.1, sat: 1.0, bl: 0.05 }, views: {
  cover: { size: WIDE, cp: [-2.5, 2.4, 12.5], ct: [0.5, 1.35, 0], sh: [1.02, -0.1], fov: 23 },
  panel: { size: TALL, cp: [3, 2.4, 10], ct: [0.6, 1.35, 0], fov: 30 },
  strip: { size: STRIP, cp: [-1.5, 2.4, 11], ct: [0.5, 1.5, 0], sh: [3.1, 0], fov: 13 },
  loud: { size: WIDE, cp: [5, 2.8, 9.5], ct: [0.5, 1.3, 0], sh: [1.18, -0.05], fov: 28, v: 1 },
  end: { size: WIDE, cp: [-5.5, 4.0, 10.5], ct: [0.4, 1.2, 0], sh: [1.0, -0.05], fov: 28 },
} };

// ---------- Новогодние сцены: общие предметы ----------
const NY = `
#define UU(v) { vec2 z_=v; if(z_.x<r.x) r=z_; }
float firD(vec3 p,float h,float R){ float rho=length(p.xz),a=atan(p.z,p.x),d=1e9; for(int i=0;i<5;i++){ float f=float(i); float base=h*(.12+.17*f),top=min(base+h*(.42-.03*f),h*1.02),rad=R*(1.-.17*f); float rr=rho*(1.+.08*cos(a*(11.-f)+f*2.)); vec2 n=normalize(vec2(top-base,rad)); d=min(d,max(dot(vec2(rr,p.y-top),n),base+(rad-rho)*.28-p.y)); } return d-.012; }
float starD(vec3 p,float R,float ri,float th){ float k=1.2566371,a=atan(p.x,p.y); a=abs(mod(a+k*.5,k)-k*.5); vec2 q=length(p.xy)*vec2(cos(a),sin(a)),e=ri*vec2(.809,.5878)-vec2(R,0.); vec2 n=normalize(vec2(e.y,-e.x)); return (dot(q-vec2(R,0.),n)+abs(p.z)*th)/sqrt(1.+th*th)-.012; }
vec2 gift(vec3 p,vec3 b,float ib,float ir){ float bd=length(p)-length(b)*1.5; if(bd>.6) return vec2(bd,ib); vec2 r=vec2(sdBox(p,b,.025),ib); U(sdBox(p-vec3(0,b.y-.09,0),vec3(b.x+.035,.11,b.z+.035),.025),ib) float w=b.x*.17; U(sdBox(p-vec3(0,.012,0),vec3(w,b.y+.02,b.z+.048),.012),ir) U(sdBox(p-vec3(0,.012,0),vec3(b.x+.048,b.y+.02,w),.012),ir)
  float s=b.x*1.5; vec3 q=(p-vec3(0,b.y+.03,0))/s; q.xz*=rot(.5); q.x=abs(q.x); vec3 k=q-vec3(.17,.13,0.); k.xy*=rot(.55); k.x*=.72; U(ext(abs(length(k.xy)-.13)-.02,k.z,.1,.01)*s*.8,ir) U(sdBox(q-vec3(0,.05,0),vec3(.06,.05,.09),.03)*s,ir) return r; }
vec2 bauble(vec3 p,float R,float id,float ic){ vec2 r=vec2(length(p)-R,id); U(sdCyl(p-vec3(0,R+.015,0),R*.2,R*.12,.008),ic) U(sdTor((p-vec3(0,R*1.27,0)).xzy,R*.1,R*.022),ic) return r; }
float flake(vec3 p,float R,float w){ float a=atan(p.y,p.x),k=1.0471976; a=mod(a+k*.5,k)-k*.5; vec3 q=vec3(length(p.xy)*vec2(cos(a),abs(sin(a))),p.z); float d=sdCap(q,vec3(0),vec3(R,0,0),w); d=smin(d,sdCap(q,vec3(R*.42,0,0),vec3(R*.62,R*.2,0),w*.85),w*.6); d=smin(d,sdCap(q,vec3(R*.66,0,0),vec3(R*.9,R*.24,0),w*.8),w*.6); d=smin(d,sdCap(q,vec3(R*.24,0,0),vec3(R*.24*.75,R*.24*.433,0),w*.8),w*.6); return smin(d,length(q-vec3(R,0,0))-w*1.5,w); }
float snowfall(vec3 p,float s,float R){ vec3 i=floor(p/s),q=p-(i+.5)*s; vec3 o=(vec3(h31(i),h31(i+7.),h31(i+13.))-.5)*s*.5; float wall=s*.5-max(abs(q.x),max(abs(q.y),abs(q.z))); return min(length(q-o)-R*(.5+h31(i+23.)),wall+s*.22-R); }
`;

// ---------- Новый год, зимняя ночь: деревня под снегом ----------
S.nynight = { glsl: NY + `
#define SUN vec3(-.55,.75,.6)
#define SUNR .05
#define SUNC vec3(.42,.56,1.)
#define STP .72
#define STEPS 240
#define BNC 5
#define FOG
vec3 env(vec3 d){ float k=clamp(d.y,0.,1.); vec3 c=mix(hx(0x31509C),hx(0x070F30),smoothstep(0.,.36,k))*.8; float w=d.x*3.+1.6*vn2(vec2(d.x*2.5,1.)); float au=exp(-pow((d.y-.2-.06*sin(w*1.4)-.03*sin(w*3.1))*11.,2.)); c+=mix(hx(0x1FB79A),hx(0x6A5BE0),smoothstep(.12,.32,d.y))*au*(.35+.6*vn2(vec2(w*4.,d.y*2.)))*.8; vec3 q=d*95.,i=floor(q); float h=h31(i); if(h>.982&&d.y>.04){ vec3 o=vec3(h31(i+3.),h31(i+7.),h31(i+11.))*.6+.2; c+=vec3(.9,.95,1.)*smoothstep(.2,.0,length(q-i-o))*(.4+2.5*pow(h31(i+19.),3.)); } return c; }
float fog(vec3 o,vec3 d,float t,out vec3 c){ c=hx(0x3A5CA8); if(t>59.) return 0.; return 1.-exp(-max(t-9.,0.)*.03); }
float H(vec2 p){ return .16*sin(p.x*.8+1.)*cos(p.y*.55)+.08*sin(p.x*1.7+p.y*1.1)+1.1*smoothstep(-3.5,-12.,p.y)*(1.+.5*sin(p.x*.5+2.)); }
vec2 house(vec3 p,float s){ p/=s; float bd=length(p-vec3(0,.6,0))-1.35; if(bd>.5) return vec2(bd*s,2.); vec2 r=vec2(sdBox(p-vec3(0,.4,0),vec3(.62,.5,.5),.02),2.); vec2 g=vec2(abs(p.x),p.y-1.5); float rf=dot(g,normalize(vec2(1.,1.))); U(max(max(rf+.02,-(p.y-.7)),abs(p.z)-.5),2.) float sn=max(max(rf-.07,-(rf+.045)),max(abs(p.z)-.64,-(p.y-.66))); U(sn-.035,3.) U(sdBox(p-vec3(.32,1.42,-.15),vec3(.1,.28,.1),.01),4.) U(sdBox(p-vec3(.32,1.73,-.15),vec3(.13,.05,.13),.04),3.)
  { vec3 q=p; q.x=abs(q.x)-.33; U(sdBox(q-vec3(0,.5,.5),vec3(.13,.16,.015),.004),5.) U(sdBox(q-vec3(0,.5,.515),vec3(.012,.17,.015),.003),4.) U(sdBox(q-vec3(0,.5,.515),vec3(.14,.012,.015),.003),4.) U(sdBox(q-vec3(0,.32,.53),vec3(.17,.025,.05),.015),3.) } U(sdBox(p-vec3(0,.3,.5),vec3(.11,.3,.02),.005),4.) U(max(length(p.xy-vec2(0,1.05))-.11,abs(p.z-.5)-.015),5.)
  { vec3 q=p; q.z=abs(q.z+.02)-.22; U(sdBox(vec3(abs(q.x)-.62,q.y-.5,q.z),vec3(.015,.15,.11),.004),5.) } r.x*=s; return r; }
#define FIR(x,z,h) { vec3 q=p-vec3(x,H(vec2(x,z))-.08,z); float b_=length(q-vec3(0,h*.5,0))-h*.66; if(b_>.5) { U(b_,6.) } else { U(firD(q,h,h*.36)*.8,6.) U(sdCyl(q,h*.045,h*.2,.01),4.) } }
vec2 map(vec3 p){ vec2 r=vec2((p.y-H(p.xz))*.85,1.);
  { vec3 q=p-vec3(.35,H(vec2(.35,-.9)),-.9); q.xz*=rot(-.3); UU(house(q,1.25)) q=p-vec3(2.75,H(vec2(2.75,-2.6)),-2.6); q.xz*=rot(.35); UU(house(q,1.1)) q=p-vec3(-1.95,H(vec2(-1.95,-3.4)),-3.4); q.xz*=rot(-.5); UU(house(q,1.)) }
  FIR(1.95,-.35,1.9) FIR(-1.15,-1.2,2.3) FIR(3.6,-.7,2.5) FIR(-2.7,-.9,1.5) FIR(1.35,-3.6,3.) FIR(-.4,-4.6,2.7) FIR(4.3,-4.2,3.4) FIR(-3.4,-4.8,3.1)
  { vec3 q=p-vec3(-.95,H(vec2(-.95,1.15)),1.15); q.xz*=rot(-.25); float b_=length(q-vec3(0,.6,0))-1.; if(b_>.4){ U(b_,3.) } else { U(smin(length(q-vec3(0,.27,0))-.34,length(q-vec3(0,.72,0))-.24,.05),3.) U(length(q-vec3(0,1.05,0))-.175,3.) U(sdTor(q-vec3(0,.89,0),.165,.045),7.) U(sdCap(q,vec3(.12,.86,.14),vec3(.17,.62,.23),.04),7.) U(sdCap(q,vec3(0,1.05,.15),vec3(0,1.03,.36),.024),8.) vec3 e=q; e.x=abs(e.x); U(length(e-vec3(.06,1.1,.155))-.02,4.) U(length(q-vec3(0,.8,.225))-.022,4.) U(length(q-vec3(0,.68,.235))-.022,4.) U(sdCyl(q-vec3(0,1.2,0),.2,.015,.01),4.) U(sdCyl(q-vec3(0,1.32,0),.13,.12,.015),4.) U(sdCyl(q-vec3(0,1.25,0),.135,.025,.01),7.) U(sdCap(q,vec3(.2,.76,0),vec3(.52,.98,.05),.014),4.) U(sdCap(q,vec3(-.2,.76,0),vec3(-.52,.92,.08),.014),4.) } }
  U(length(p-vec3(4.6,7.2,-17.))-1.25,9.) if(!gSh&&p.z>-7.&&p.z<4.5) U(snowfall(p,1.25,.019),10.) return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5||(id>2.5&&id<3.5)) return M(vec3(.86,.9,.97),.7,0.,.15,0.,vec3(0),vec3(0)); if(id<2.5) return M(hx(0x8A4B33)*(.8+.25*sin(p.y*60.)),.7,0.,.1,0.,vec3(0),vec3(0)); if(id<4.5) return plastic(hx(0x2A1C1C),.5); if(id<5.5){ M m=mk(vec3(.5)); m.emit=hx(0xFFB44A)*4.5; return m; } if(id<6.5){ float s=smoothstep(.44,.52,fbm3(p*vec3(3.2,4.5,3.2)+3.)+.35*(n.y-.28)); return M(mix(hx(0x1F6A54),vec3(.86,.9,.97),s),.7,0.,.15,0.,vec3(0),vec3(0)); } if(id<7.5) return plastic(hx(0xD8342F),.5); if(id<8.5) return plastic(hx(0xF08A2C),.4); if(id<9.5){ M m=mk(vec3(.5)); m.emit=vec3(1.05,.98,.8)*mix(.55,1.1,smoothstep(.35,.62,fbm3(p*1.5+4.))); return m; } M m=mk(vec3(.95)); m.emit=vec3(.35,.4,.5); return m; }
`, all: { fov: 30, vig: 0.3, bl: 0.4, sat: 1.05, ex: 1.25 }, views: {
  cover: { size: WIDE, cp: [-1.2, 1.9, 11], ct: [0.6, 1.35, -1], sh: [0.72, -0.22], fov: 30, sc: ['0B1640', 0.8, 0.12, 0.6] },
  panel: { size: TALL, cp: [-2.2, 1.7, 8], ct: [0.35, 1.85, -1], fov: 42 },
  strip: { size: STRIP, cp: [-1, 1.7, 11], ct: [0.6, 1.15, -1], sh: [3, 0], fov: 12, sc: ['0F1D4E', 0.94, 0.36, 0.7] },
  loud: { size: WIDE, cp: [2.6, 1.5, 9], ct: [0.4, 1.5, -1], sh: [0.9, -0.25], fov: 36, sc: ['0B1640', 0.85, 0.3, 0.75] },
  end: { size: WIDE, cp: [-4.2, 2.8, 10], ct: [0.4, 1.3, -1], sh: [0.72, -0.15], fov: 33, sc: ['0B1640', 0.8, 0.12, 0.6] },
} };

// ---------- Новый год, красный: подарки, шары и золотые ёлки ----------
S.nyred = { glsl: NY + `
#define SUN vec3(-.6,.85,.55)
#define SUNR .06
#define SUNC vec3(1.9,1.75,1.55)
#define STP .75
#define STEPS 220
vec3 env(vec3 d){ vec3 c=mix(hx(0x8E1420),hx(0xFFC9B0),smoothstep(-.2,.9,d.y))*.7; c+=vec3(2.8,2.6,2.3)*smoothstep(.86,.95,dot(d,normalize(vec3(-.35,.75,.55)))); c+=vec3(1.5,1.3,1.1)*smoothstep(.1,.03,abs(d.x-.75))*smoothstep(-.1,.2,d.y)*step(0.,d.z); return c; }
vec2 cane(vec3 p){ float d=sdCap(p,vec3(0),vec3(0,1.25,0),.085); vec3 q=p-vec3(.26,1.25,0); float t=max(sdTor(q.xzy,.26,.085),-q.y); return vec2(min(d,min(t,length(p-vec3(.52,1.22,0))-.085)),7.); }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(smin(p.y,p.z+3.4,1.8),1.)
  { vec3 q=p-vec3(.45,.72,-.55); q.xz*=rot(.32); UU(gift(q,vec3(.8,.72,.8),3.,4.)) q=p-vec3(.5,1.87,-.55); q.xz*=rot(-.25); UU(gift(q,vec3(.5,.4,.5),2.,3.)) q=p-vec3(-1.05,.42,.35); q.xz*=rot(-.4); UU(gift(q,vec3(.48,.42,.48),5.,4.)) q=p-vec3(1.95,.36,.55); q.xz*=rot(.55); UU(gift(q,vec3(.42,.36,.42),4.,2.)) }
  { vec3 q=p-vec3(2.6,.0,-1.35); float a=atan(q.z,q.x); U(max(dot(vec2(length(q.xz)*(1.+.035*cos(a*22.)),q.y-2.9),normalize(vec2(2.9,.72))),-q.y)*.85,4.) U(starD(q-vec3(0,3.12,0),.3,.13,1.4),4.) q=p-vec3(-1.95,.0,-1.3); a=atan(q.z,q.x); U(max(dot(vec2(length(q.xz)*(1.+.035*cos(a*20.)),q.y-2.15),normalize(vec2(2.15,.6))),-q.y)*.85,3.) U(starD(q-vec3(0,2.33,0),.24,.1,1.4),4.) }
  UU(bauble(p-vec3(.55,.36,1.25),.36,6.,4.)) { vec3 q=p-vec3(-.2,.24,1.45); q.xy*=rot(.9); UU(bauble(q,.24,4.,4.)) q=p-vec3(1.25,.2,1.6); q.xy*=rot(-1.1); UU(bauble(q,.2,3.,4.)) q=p-vec3(-1.95,.3,1.05); q.xy*=rot(.7); UU(bauble(q,.3,6.,4.)) q=p-vec3(2.85,.27,.95); q.xy*=rot(-.8); UU(bauble(q,.27,5.,4.)) }
  { vec3 q=p-vec3(1.72,.02,-.35); q.xy*=rot(-.2); q.xz*=rot(.3); UU(cane(q)) }
  UU(bauble(p-vec3(-.75,2.75,-.2),.34,6.,4.)) U(sdCap(p,vec3(-.75,3.2,-.2),vec3(-.75,9.,-.2),.008),4.) UU(bauble(p-vec3(1.6,3.15,.1),.27,4.,4.)) U(sdCap(p,vec3(1.6,3.5,.1),vec3(1.6,9.,.1),.008),4.) UU(bauble(p-vec3(-1.6,3.45,-.8),.2,3.,4.)) U(sdCap(p,vec3(-1.6,3.7,-.8),vec3(-1.6,9.,-.8),.008),4.) UU(bauble(p-vec3(3.35,2.6,-.2),.3,6.,4.)) U(sdCap(p,vec3(3.35,3.,-.2),vec3(3.35,9.,-.2),.008),4.)
  for(int i=0;i<9;i++){ float f=float(i); vec2 c=vec2(-2.4+f*.68,1.75+.55*sin(f*2.6)); U(length(p-vec3(c.x,.05,c.y))-.05-.02*sin(f*4.),4.) } return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return plastic(uV>.5?hx(0x6E0C18):hx(0x98141F),.6); if(id<2.5) return plastic(hx(0xC01F2C),.2); if(id<3.5) return plastic(hx(0xE9DAC6),.25); if(id<4.5) return metal(hx(0xF3C468),.16); if(id<5.5) return plastic(hx(0x176B4C),.22); if(id<6.5) return metal(hx(0xD9202E),.07); float s=smoothstep(.46,.54,abs(fract(p.y*2.5+p.x*1.5+p.z*.8)-.5)*2.); return plastic(mix(hx(0xFBF6EC),hx(0xCF1F2C),s),.12); }
`, all: { fov: 26, vig: 0.35, bl: 0.08, sat: 0.96, ex: 0.82, slow: 2, dn: 0.028 }, views: {
  cover: { size: WIDE, cp: [-2.2, 2.5, 12], ct: [0.5, 1.6, 0], sh: [0.76, -0.06], fov: 27 },
  panel: { size: TALL, cp: [2.6, 2.5, 9.5], ct: [0.6, 1.6, 0], fov: 32 },
  strip: { size: STRIP, cp: [-1.5, 2.2, 11], ct: [0.5, 1.45, 0], sh: [3.1, 0], fov: 13 },
  loud: { size: WIDE, cp: [4.2, 2.3, 9.5], ct: [0.5, 1.6, 0], sh: [1.08, -0.05], fov: 31, v: 1 },
  end: { size: WIDE, cp: [-4.8, 4.2, 9.5], ct: [0.5, 1.4, 0], sh: [0.92, -0.05], fov: 30 },
} };

// ---------- Новый год, мороз: ледяная снежинка и заснеженные ели ----------
S.nyfrost = { glsl: NY + `
#define SUN vec3(-.6,.7,.55)
#define SUNR .05
#define SUNC vec3(1.55,1.5,1.4)
#define STP .72
#define STEPS 240
#define BNC 8
vec3 env(vec3 d){ vec3 c=mix(hx(0xBBD9F2),hx(0x6FA8DE),smoothstep(-.1,.75,d.y))*.8; c+=vec3(2.2)*smoothstep(.86,.95,dot(d,normalize(vec3(-.4,.7,.55)))); c+=vec3(1.1,1.2,1.35)*smoothstep(.12,.03,abs(d.x-.7))*step(0.,d.z); return c; }
float H(vec2 p){ return .12*sin(p.x*.9+.6)*cos(p.y*.7)+.05*sin(p.x*2.1+p.y*1.3); }
#define FIR(x,z,h) { vec3 q=p-vec3(x,H(vec2(x,z))-.05,z); float b_=length(q-vec3(0,h*.5,0))-h*.66; if(b_>.5) { U(b_,2.) } else { U(firD(q,h,h*.36)*.8,2.) } }
vec2 map(vec3 p){ vec2 r=vec2(1e9,0.); U(smin(p.y-H(p.xz),p.z+4.2,2.4)*.9,1.)
  { vec3 q=p-vec3(.55,1.95,-.35); q.xz*=rot(-.28); q.xy*=rot(.2); float b_=length(q)-2.; if(b_>.4){ U(b_,3.) } else U(flake(q,1.62,.095)*.9,3.) }
  { vec3 q=p-vec3(-1.6,3.05,-.9); q.xz*=rot(.35); U(flake(q,.55,.036)*.9,4.) q=p-vec3(2.95,3.15,-.7); q.xz*=rot(-.4); q.xy*=rot(.3); U(flake(q,.62,.04)*.9,5.) q=p-vec3(-2.35,1.55,.1); q.xz*=rot(.5); U(flake(q,.36,.026)*.9,4.) }
  FIR(2.75,-.9,2.4) FIR(-1.75,-1.35,2.1) FIR(3.7,-2.,3.) FIR(-2.9,-2.2,2.7) FIR(1.7,-2.4,2.9)
  { vec3 q=p-vec3(-1.05,.3,.95); q.xz*=rot(.5); if(!gSh) U(sdBox(q,vec3(.3),.05),6.) q=p-vec3(-1.6,.2,1.35); q.xz*=rot(-.3); if(!gSh) U(sdBox(q,vec3(.2),.04),6.) q=p-vec3(-1.02,.78,.95); q.xz*=rot(-.2); if(!gSh) U(sdBox(q,vec3(.18),.04),6.) }
  UU(bauble(p-vec3(1.75,.4,.95),.38,5.,4.)) { vec3 q=p-vec3(1.05,.24,1.35); q.xy*=rot(1.); UU(bauble(q,.23,4.,4.)) q=p-vec3(2.6,.26,.95); q.xy*=rot(-.9); UU(bauble(q,.24,7.,4.)) } U(length(p-vec3(.1,.13,1.55))-.13,5.) U(length(p-vec3(-.35,.09,1.8))-.09,4.)
  if(!gSh&&p.z>-3.&&p.z<4.) U(snowfall(p+vec3(.3,.1,.2),1.,.02),8.) return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) { float w=smoothstep(.25,1.5,p.y+.35*(p.z+3.)*step(p.z,-2.)); return M(mix(uV>.5?hx(0x5C9AD8):hx(0xDDEBF8),uV>.5?hx(0x1C5AA6):hx(0x7FB4E2),w),.7,0.,.2,0.,vec3(0),vec3(0)); } if(id<2.5){ float s=smoothstep(.44,.52,fbm3(p*vec3(3.2,4.5,3.2)+3.)+.35*(n.y-.28)); return M(mix(hx(0x3C7FB8),vec3(.9,.94,.98),s),.6,0.,.2,0.,vec3(0),vec3(0)); } if(id<3.5) return glass(vec3(3.4,1.1,.2),0.); if(id<4.5) return metal(vec3(.88,.92,.97),.1); if(id<5.5) return metal(hx(0x3F8FE0),.08); if(id<6.5) return glass(vec3(1.1,.35,.08),.02); if(id<7.5) return plastic(vec3(.93,.95,.98),.12); return mk(vec3(.95)); }
`, all: { fov: 27, vig: 0.15, bl: 0.05, sat: 1.05, ex: 0.78, slow: 3, dn: 0.028 }, views: {
  cover: { size: WIDE, cp: [-1.6, 2.1, 12], ct: [0.5, 1.75, 0], sh: [0.72, -0.04], fov: 27 },
  panel: { size: TALL, cp: [-2.4, 2.1, 9.5], ct: [0.5, 1.75, 0], fov: 32 },
  strip: { size: STRIP, cp: [-1, 2.1, 11], ct: [0.5, 1.9, 0], sh: [3.1, 0], fov: 13 },
  loud: { size: WIDE, cp: [3.4, 2.0, 10], ct: [0.5, 1.75, 0], sh: [0.95, -0.04], fov: 31, v: 1, sc: ['1550A6', 0.92, 0.35, 0.78] },
  end: { size: WIDE, cp: [-4.2, 3.4, 10.5], ct: [0.4, 1.6, 0], sh: [0.86, -0.04], fov: 29 },
} };

// ---------- Новый год, гирлянда: ёлка в огнях ----------
S.nylights = { glsl: NY + `
#define SUN vec3(-.6,.8,.6)
#define SUNR .08
#define SUNC vec3(.75,.68,.5)
#define STP .7
#define STEPS 260
#define BNC 5
#define FOG
vec3 pick(float h){ return h<.3?hx(0xFFC04A):(h<.52?hx(0xFF5A48):(h<.74?hx(0x58D98C):(h<.88?hx(0x5AA8FF):hx(0xFFE9B0)))); }
vec3 env(vec3 d){ vec3 c=mix(hx(0x0B3226),hx(0x061A15),smoothstep(-.1,.7,d.y)); c+=vec3(1.5,1.3,1.)*smoothstep(.86,.95,dot(d,normalize(vec3(-.4,.7,.6)))); if(d.z<-.2){ vec2 u=d.xy/-d.z; for(int k=0;k<3;k++){ float s=.085+.035*float(k); vec2 g=u/s+float(k)*7.3,i=floor(g); float h=h21(i+float(k)*31.); if(h>.5){ vec2 o=h22(i+3.)*.4+.3; float R=.17+.12*h21(i+9.),l=length(g-i-o); c+=pick(h21(i+17.))*(.35+.65*h21(i+5.))*smoothstep(R,R*.86,l)*(.55+.45*smoothstep(R*.5,R,l))*smoothstep(-.02,.1,u.y)*.75; } } } return c; }
float fog(vec3 o,vec3 d,float t,out vec3 c){ c=hx(0x0B3226); if(t>59.) return 0.; return 1.-exp(-max(t-13.,0.)*.09); }
vec2 bulbs(vec3 q,float h,float R){ vec2 r=vec2(1e9,10.); float rho=length(q.xz),a=atan(q.z,q.x); for(int i=0;i<5;i++){ float f=float(i); float y=h*(.135+.17*f),rad=R*(1.-.17*f)*.97,n=max(4.,floor(13.-2.3*f)),k=6.2831853/n,ph=f*.7,c=floor((a+ph)/k+.5),b=a+ph-c*k; float up=.05*cos(c*2.4); vec3 e=vec3(rho*cos(b)-rad,q.y-y-up,rho*sin(b)); float hh=h21(vec2(mod(c+n*4.,n),f+2.)); float d=length(e*vec3(1.,.82,1.))-.068; if(mod(c+f+40.,3.)<.5) { U(length(e-vec3(-.01,-.05,0.))-.125,hh<.5?7.:8.) } else U(d*.85,10.+hh) } return r; }
vec2 map(vec3 p){ vec2 r=vec2(p.y,1.); vec3 t=p-vec3(.7,0.,-.6);
  { float b_=length(t-vec3(0,1.9,0))-2.5; if(b_>.5){ U(b_,2.) } else { float a=atan(t.z,t.x); U((firD(t,3.7,1.45)+.016*sin(a*64.+9.*vn3(t*3.5)+t.y*5.)+.03*(vn3(t*11.)-.5))*.75,2.) U(sdCyl(t,.16,.5,.02),3.) UU(bulbs(t,3.7,1.45)) U(starD(t-vec3(0,3.98,0),.38,.16,1.3),6.) } }
  { vec3 q=p-vec3(-.75,.4,.75); q.xz*=rot(-.35); UU(gift(q,vec3(.46,.4,.46),4.,5.)) q=p-vec3(1.95,.34,.75); q.xz*=rot(.45); UU(gift(q,vec3(.42,.34,.42),9.,5.)) q=p-vec3(.35,.26,1.25); q.xz*=rot(.2); UU(gift(q,vec3(.32,.26,.32),5.,4.)) }
  { vec3 q=p-vec3(-1.6,.24,1.15); q.xy*=rot(.9); UU(bauble(q,.24,7.,5.)) q=p-vec3(1.15,.2,1.6); q.xy*=rot(-.9); UU(bauble(q,.2,8.,5.)) q=p-vec3(2.85,.27,.6); q.xy*=rot(-.6); UU(bauble(q,.27,7.,5.)) }
  for(int j=0;j<2;j++){ float f=float(j); vec3 q=p-vec3(f*1.3,4.15-.35*f+0.,1.1-2.6*f); float s=3.4,x=mod(q.x+s*.5,s)-s*.5,y=.32*x*x/(s*s*.25)-.0; float w=length(vec2(q.y-y,q.z))*.85-.014; U(w,3.) float g=.42,c=floor(q.x/g+.5); float xb=c*g,xm=mod(xb+s*.5,s)-s*.5; vec3 e=q-vec3(xb,.32*xm*xm/(s*s*.25)-.12,0.); U((length(e*vec3(1.,.72,1.))-.075)*.8,10.+h21(vec2(c,f+5.))) U(sdCyl(e-vec3(0,.1,0),.03,.035,.005),3.) }
  return r; }
M mat(float id,vec3 p,vec3 n){ if(id<1.5) return plastic(hx(0x0F3A2C),.28); if(id<2.5) return M(hx(0x1C6B47)*(.65+.7*vn3(p*9.)),.6,0.,.25,0.,vec3(0),vec3(0)); if(id<3.5) return plastic(hx(0x16261E),.5); if(id<4.5) return plastic(hx(0xB9232C),.2); if(id<5.5) return metal(hx(0xF2C56A),.16); if(id<6.5){ M m=metal(hx(0xFFD27A),.2); m.emit=hx(0xFFB63A)*1.1; return m; } if(id<7.5) return metal(hx(0xF0BC5A),.07); if(id<8.5) return metal(hx(0xD3252E),.07); if(id<9.5) return plastic(hx(0xF6EEDC),.25); M m=mk(vec3(.5)); float f=.45+.55*max(0.,dot(n,normalize(uCp-p))); m.emit=pick(id-10.)*4.2*f; return m; }
`, all: { fov: 27, vig: 0.3, bl: 0.5, sat: 1.05, ex: 1.2 }, views: {
  cover: { size: WIDE, cp: [-1.2, 1.9, 12], ct: [0.7, 2.1, 0], sh: [0.82, 0], fov: 26, sc: ['0A2A21', 0.88, 0.2, 0.62] },
  panel: { size: TALL, cp: [-1.8, 1.8, 9.5], ct: [0.7, 2.1, 0], fov: 34 },
  strip: { size: STRIP, cp: [-1, 2.4, 11], ct: [0.7, 3.25, 0], sh: [3, 0], fov: 15, sc: ['0A2A21', 0.95, 0.38, 0.7] },
  loud: { size: WIDE, cp: [2.6, 1.6, 9.5], ct: [0.7, 2.1, 0], sh: [1.0, 0], fov: 32, sc: ['0A2A21', 0.9, 0.35, 0.78] },
  end: { size: WIDE, cp: [-4.2, 3.2, 10.5], ct: [0.6, 1.9, 0], sh: [0.84, 0], fov: 30, sc: ['0A2A21', 0.88, 0.2, 0.62] },
} };

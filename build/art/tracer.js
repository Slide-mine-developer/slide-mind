/* Трассировщик путей на WebGL2: рисует трёхмерные сцены для шаблонов (см. scenes.js, запуск: electron build/art/render.js).
 * Работает только при подготовке картинок, в саму программу не входит. */
/* eslint-disable */
const LIB = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uR; uniform int uF; uniform vec3 uCp, uCt; uniform float uFov, uAp, uFoc, uV; uniform vec2 uSh;
out vec4 fragOut;
#define PI 3.14159265
uint gs;
uint pcg(){ uint s=gs; gs=gs*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
float rnd(){ return float(pcg()>>8u)/16777216.; }
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm2(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn2(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*vn3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float sdBox(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sdBox2(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float sdCyl(vec3 p,float r,float h,float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float sdTor(vec3 p,float R,float r){ return length(vec2(length(p.xz)-R,p.y))-r; }
float sdCap(vec3 p,vec3 a,vec3 b,float r){ vec3 pa=p-a,ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r; }
float ext(float d2,float z,float h,float e){ vec2 w=vec2(d2+e,abs(z)-h+e); return min(max(w.x,w.y),0.)+length(max(w,0.))-e; }
struct M{ vec3 col; float rough; float metal; float coat; float ior; vec3 ab; vec3 emit; };
M mk(vec3 c){ return M(c,.35,0.,0.,0.,vec3(0),vec3(0)); }
M plastic(vec3 c,float r){ return M(c,r,0.,1.,0.,vec3(0),vec3(0)); }
M metal(vec3 c,float r){ return M(c,r,1.,1.,0.,vec3(0),vec3(0)); }
M glass(vec3 ab,float r){ return M(vec3(1),r,0.,1.,1.45,ab,vec3(0)); }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
vec3 hx(int h){ return lin(vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.); }
bool gSh=false;
#define U(a,b) if((a)<r.x) r=vec2(a,b);
`;
const CORE = `
#ifndef STEPS
#define STEPS 170
#endif
#ifndef STP
#define STP .92
#endif
#ifndef FAR
#define FAR 60.
#endif
#ifndef BNC
#define BNC 7
#endif
float march(vec3 ro,vec3 rd,float s,float far){ float t=0.; for(int i=0;i<STEPS;i++){ float d=map(ro+rd*t).x*s; if(d<.0004+.00025*t) return t; t+=d*STP; if(t>far) return -1.; } return t>far*.7?-1.:t; }
vec3 nrm(vec3 p,float t){ float e=.0006+.0003*t; vec3 n=vec3(0); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=k*map(p+k*e).x; } return normalize(n); }
void bas(vec3 n,out vec3 a,out vec3 b){ float s=n.z>=0.?1.:-1.; float q=-1./(s+n.z),c=n.x*n.y*q; a=vec3(1.+s*n.x*n.x*q,s*c,-s*n.x); b=vec3(c,s+n.y*n.y*q,-n.y); }
vec3 cosd(vec3 n){ float r=sqrt(rnd()),f=6.2831853*rnd(); vec3 a,b; bas(n,a,b); return normalize(a*r*cos(f)+b*r*sin(f)+n*sqrt(max(0.,1.-r*r))); }
vec3 lobe(vec3 d,float a){ if(a<.002) return d; float u=rnd(),f=6.2831853*rnd(); float c=sqrt((1.-u)/(1.+(a*a*a*a-1.)*u)); float s=sqrt(max(0.,1.-c*c)); vec3 x,y; bas(d,x,y); return normalize(x*s*cos(f)+y*s*sin(f)+d*c); }
vec3 trace(vec3 ro,vec3 rd){
  vec3 L=vec3(0),T=vec3(1); bool sp=true,in_=false; vec3 sd=normalize(SUN);
  for(int b=0;b<BNC;b++){
    float t=march(ro,rd,in_?-1.:1.,FAR);
#ifdef FOG
    if(b==0){ float tt=t<0.?FAR:t; vec3 fc; float f=fog(ro,rd,tt,fc); L+=T*fc*f; T*=1.-f; }
#endif
    if(t<0.){ if(in_) break; vec3 e=env(rd); if(b>0) e=min(e,vec3(sp?14.:3.5)); L+=T*e;
      if(sp&&b>0){ float c=dot(rd,sd); if(c>cos(SUNR)) L+=T*min(SUNC/(SUNR*SUNR),vec3(25.)); } break; }
    vec3 p=ro+rd*t; float id=map(p).y; vec3 n=nrm(p,t); M m=mat(id,p,n);
    L+=T*(b==0?m.emit:min(m.emit,vec3(20.)));
    if(m.ior>1.){
      if(in_) T*=exp(-m.ab*t);
      vec3 nn=in_?-n:n; if(m.rough>.01) nn=lobe(nn,m.rough); float c=clamp(-dot(rd,nn),0.,1.); float eta=in_?m.ior:1./m.ior; float r0=pow((1.-m.ior)/(1.+m.ior),2.);
      vec3 rf=refract(rd,nn,eta); float cc=in_&&dot(rf,rf)>0.?abs(dot(rf,nn)):c; float F=r0+(1.-r0)*pow(1.-cc,5.); if(dot(rf,rf)<.1) F=1.;
      float e=.003+.0008*t; if(rnd()<F){ rd=reflect(rd,nn); ro=p+(in_?-n:n)*e; } else { rd=rf; ro=p-(in_?-n:n)*e; in_=!in_; } sp=true; continue;
    }
    if(dot(n,rd)>0.) n=-n; float e=.002+.0006*t; ro=p+n*e;
    if(m.metal>.5){ vec3 h=lobe(n,m.rough); float c=clamp(-dot(rd,h),0.,1.); T*=m.col+(1.-m.col)*pow(1.-c,5.); rd=reflect(rd,h); if(dot(rd,n)<0.) rd=reflect(rd,n); sp=true; }
    else {
      float c=clamp(-dot(rd,n),0.,1.); float F=m.coat*(.045+.955*pow(1.-c,5.)*(1.-.7*m.rough));
      if(rnd()<F){ vec3 h=lobe(n,m.rough); rd=reflect(rd,h); if(dot(rd,n)<0.) rd=reflect(rd,n); sp=m.rough<.25; }
      else { T*=m.col; vec3 ld=normalize(sd+SUNR*(vec3(rnd(),rnd(),rnd())*2.-1.)); float nl=dot(n,ld); if(nl>0.){ gSh=true; float s=march(ro,ld,1.,FAR); gSh=false; if(s<0.) L+=T*SUNC*nl; } rd=cosd(n); sp=false; }
    }
    if(b>2){ float q=clamp(max(T.x,max(T.y,T.z)),.05,.97); if(rnd()>q) break; T/=q; }
  }
  return L;
}
void main(){
  uvec2 ip=uvec2(gl_FragCoord.xy); gs=ip.x*1973u+ip.y*9277u+uint(uF)*26699u; pcg(); gs^=uint(uF)*2654435761u; pcg();
  vec2 j=vec2(rnd()+rnd(),rnd()+rnd())-.5; vec2 uv=(2.*(gl_FragCoord.xy-.5+j)-uR)/uR.y-uSh;
  vec3 w=normalize(uCt-uCp),u=normalize(cross(w,vec3(0,1,0))),v=cross(u,w);
  vec3 rd=normalize(uv.x*u+uv.y*v+w/tan(uFov*.5*PI/180.)),ro=uCp;
  if(uAp>0.){ vec3 f=ro+rd*(uFoc/dot(rd,w)); float r=uAp*sqrt(rnd()),a=6.2831853*rnd(); ro+=u*r*cos(a)+v*r*sin(a); rd=normalize(f-ro); }
  vec3 c=trace(ro,rd); if(any(isnan(c))||any(isinf(c))) c=vec3(0); fragOut=vec4(min(c,vec3(40.)),1.);
}`;
// Подавление шума: каждая точка усредняется с похожими по окрестности
const DENOISE = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uR; uniform float uH; out vec4 o;
vec3 g(ivec2 p){ vec4 t=texelFetch(uT,clamp(p,ivec2(0),ivec2(uR)-1),0); vec3 c=t.rgb/max(t.a,1.); return sqrt(c/(1.+c)); }
void main(){ ivec2 q=ivec2(gl_FragCoord.xy); vec3 s=vec3(0); float W=0.; vec3 P[9]; for(int k=0;k<9;k++) P[k]=g(q+ivec2(k%3-1,k/3-1));
  for(int y=-6;y<=6;y++) for(int x=-6;x<=6;x++){ ivec2 r=q+ivec2(x,y); float d=0.; for(int k=0;k<9;k++){ vec3 e=P[k]-g(r+ivec2(k%3-1,k/3-1)); d+=dot(e,e); } d/=27.; float w=exp(-max(d-uH*uH*.6,0.)/(uH*uH)); s+=w*g(r); W+=w; }
  s/=W; s*=s; o=vec4(s/max(1.-s,vec3(.002)),1.); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uR; uniform float uEx,uSat,uCon,uVig,uBl; uniform vec4 uSc; uniform vec4 uSx; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 q=gl_FragCoord.xy; vec4 t=texelFetch(uT,ivec2(q),0); vec3 c=t.rgb/t.a;
  // убираем одиночные яркие точки
  vec3 mx=vec3(0); for(int i=0;i<8;i++){ ivec2 d=ivec2(i%3-1,(i/3)-1); if(i>=4) d=ivec2((i+1)%3-1,(i+1)/3-1); vec4 s=texelFetch(uT,clamp(ivec2(q)+d,ivec2(0),ivec2(uR)-1),0); mx=max(mx,s.rgb/max(s.a,1.)); } c=min(c,mx*1.15+.002);
  // мягкое свечение ярких мест: много точек с гауссовым весом и случайным поворотом
  vec3 bl=vec3(0); float ws=0.,ra=h(q)*6.283; for(int i=0;i<220;i++){ float k=(float(i)+.5)/220.; float a=float(i)*2.39996+ra,r=sqrt(k)*uR.y*.045; vec4 s=texelFetch(uT,clamp(ivec2(q+vec2(cos(a),sin(a))*r),ivec2(0),ivec2(uR)-1),0); float w=exp(-k*4.); bl+=clamp(s.rgb/max(s.a,1.)-1.1,0.,2.5)*w; ws+=w; } c+=bl/ws*uBl;
  c*=uEx; vec2 u=q/uR-.5; c*=1.-uVig*dot(u,u); c=aces(c*.8); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat); c=mix(vec3(.5),c,uCon);
  // подложка под текст: плавный переход к ровному цвету
  vec2 g=q/uR; float m=smoothstep(uSx.y,uSx.x,g.x); if(uSx.z>0.) m*=smoothstep(uSx.w,uSx.z,abs(g.y-.5)); c=mix(c,uSc.rgb,m*uSc.a);
  c+=(h(q)-.5)/170.; o=vec4(clamp(c,0.,1.),1.); }`;

function makeTracer() {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', { powerPreference: 'high-performance', preserveDrawingBuffer: true, antialias: false });
  if (!gl.getExtension('EXT_color_buffer_float') || !gl.getExtension('EXT_float_blend')) throw Error('no float targets');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); const ls = src.split('\n'); const m = /0:(\d+)/.exec(log); throw Error(log + '\n>> ' + (m ? ls[m[1] - 1] : '')); } return s; };
  const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p; };
  const post = prog(POST), den = prog(DENOISE); let cur = null, curKey = null;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  async function render(key, glsl, v, q) {
    if (curKey !== key) { if (cur) gl.deleteProgram(cur); cur = prog(LIB + glsl + CORE); curKey = key; }
    const [W, H] = v.size.map((x) => Math.round(x * q.scale)); cv.width = W; cv.height = H;
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.viewport(0, 0, W, H); gl.useProgram(cur); const u = (n) => gl.getUniformLocation(cur, n);
    gl.uniform2f(u('uR'), W, H); gl.uniform3fv(u('uCp'), v.cp); gl.uniform3fv(u('uCt'), v.ct); gl.uniform1f(u('uFov'), v.fov || 30); gl.uniform1f(u('uAp'), v.ap || 0); gl.uniform1f(u('uFoc'), v.foc || Math.hypot(v.cp[0] - v.ct[0], v.cp[1] - v.ct[1], v.cp[2] - v.ct[2])); gl.uniform1f(u('uV'), v.v || 0); gl.uniform2fv(u('uSh'), v.sh || [0, 0]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST);
    const tiles = []; const ts = 240; for (let y = 0; y < H; y += ts) for (let x = 0; x < W; x += ts) tiles.push([x, y, Math.min(ts, W - x), Math.min(ts, H - y)]);
    const px = new Float32Array(4), t0 = performance.now(); let f = 0, n = 0;
    const spp = v.spp || q.spp;
    while (f < spp && (performance.now() - t0) / 1000 < q.sec * (v.slow || 1)) {
      gl.uniform1i(u('uF'), f + 1);
      for (const t of tiles) { gl.scissor(...t); gl.drawArrays(gl.TRIANGLES, 0, 3); if (++n % q.batch === 0) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); } }
      f++; if (f % 4 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    const tex2 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex2); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const fb2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex2, 0);
    gl.useProgram(den); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform2f(gl.getUniformLocation(den, 'uR'), W, H); gl.uniform1f(gl.getUniformLocation(den, 'uH'), v.dn == null ? 0.02 : v.dn);
    gl.enable(gl.SCISSOR_TEST); for (const t of tiles) { gl.scissor(...t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); } gl.disable(gl.SCISSOR_TEST);
    gl.bindTexture(gl.TEXTURE_2D, tex2); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(post);
    const w = (n2, a) => gl.uniform1f(gl.getUniformLocation(post, n2), a); gl.uniform2f(gl.getUniformLocation(post, 'uR'), W, H); w('uEx', v.ex || 1); w('uSat', v.sat || 1.08); w('uCon', v.con || 1.04); w('uVig', v.vig == null ? 0.35 : v.vig); w('uBl', v.bl == null ? 0.18 : v.bl);
    const sc = v.sc || ['000000', 0, 0, 1], n16 = parseInt(sc[0], 16); gl.uniform4f(gl.getUniformLocation(post, 'uSc'), (n16 >> 16) / 255, ((n16 >> 8) & 255) / 255, (n16 & 255) / 255, sc[1]); gl.uniform4f(gl.getUniformLocation(post, 'uSx'), sc[2], sc[3], sc[4] || 0, sc[5] || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); const url = cv.toDataURL('image/jpeg', q.jpeg || 0.9);
    gl.deleteFramebuffer(fb); gl.deleteTexture(tex); gl.deleteFramebuffer(fb2); gl.deleteTexture(tex2); const err = gl.getError();
    return { url, spp: f, sec: (performance.now() - t0) / 1000, err };
  }
  return { render, gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?' };
}
if (typeof module === 'object' && module.exports) module.exports = { makeTracer };

// 실사 배경과 3D 손을 그리는 무대. 배경은 미리 렌더링한 그림이지만 색·방향·거리 정보를 함께 가지고 있어서
// 지팡이 불빛과 주문 빛이 방 안의 물건을 실제로 비추고 그림자를 만든다.
import * as T from '../vendor/three.js';
import { Arm, texture, LEN } from './arm3d.js';
import { art } from './lang.js';

const HALF = Math.tan(20 * Math.PI / 180), DEPTH = .72, N = 5, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rgb = s => s.split(',').map(v => (v / 255) ** 2.2);
const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const quadV = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
const roomF = `precision highp float; varying vec2 v; uniform sampler2D L0,L1,L2,C,M; uniform vec3 w0,w1,w2; uniform vec2 cover,par,shift; uniform float asp,tf,ex,time,vig,quality,res; uniform sampler2D D; uniform vec4 dr; uniform vec2 dc; uniform vec3 dl; uniform sampler2D K; uniform vec4 kr,kf; uniform vec3 kg; uniform vec3 LP[${N}],LC[${N}]; ${NOISE}
vec3 lin(vec3 c){return c*c*(c*.305+.695);}   // sRGB를 빛의 양으로
vec3 cell(float i,vec2 f){float c=mod(i,kg.x),r=floor(i/kg.x);return lin(texture2D(K,vec2((c+f.x)/kg.x,1.-(r+1.-f.y)/kg.y)).rgb);}
float cr(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
// 두 짝의 여닫이문. 닫힌 그림에서 문짝을 떼어, 열린 각도만큼 돌아간 판에 다시 입힌다. dr: 문까지의 거리, 반너비, 높이, 각도. dc: 눈높이, 올려다보는 각도. dl: 안쪽 불빛의 자리
void door(vec2 u,inout vec4 m,inout vec3 al,inout vec3 c){
  float cp=cos(dc.y),sp=sin(dc.y),k=sin(dr.w),q=cos(dr.w),gap=dr.y*(1.-q),op=smoothstep(.0,.12,dr.w),msk=texture2D(D,u).r; vec2 n=(u-.5)*2.*vec2(asp,1.)*tf; vec3 far=lin(texture2D(L2,u).rgb)*w2;
  vec3 r=vec3(n.x,cp-n.y*sp,sp+n.y*cp); float z=1./max(m.b,.017)-1.; vec3 P=r*z+vec3(0.,0.,dc.x); float s=clamp((dr.x-P.y)/(dl.y-P.y),0.,1.); c+=far*(P.y<dr.x-.02?smoothstep(gap+.16+.10*s,gap-.10,abs(mix(P.x,dl.x,s)))*op:0.);
  if(msk>.004){ vec4 fm=vec4(.5,.5,.10,1.); vec3 fa=vec3(.10); float px=2.*tf/res;
    for(int i=0;i<2;i++){ float g=i==0?-1.:1.; if(g*n.x<-.02)continue; vec2 h=vec2(g*dr.y,dr.x),d=vec2(-g*q,k); float e=cr(r.xy,d); if(abs(e)<1e-5)continue; float t=cr(h,d)/e,w=cr(h,r.xy)/e; vec2 r2=r.xy+vec2(px,0.); float fw=abs(cr(h,r2)/cr(r2,d)-w)*1.3+1e-5,cov=clamp((dr.y-w)/fw+.5,0.,1.); vec3 Q=r*t+vec3(0.,0.,dc.x); if(t<=0.||w<-.01||cov<=0.||Q.z<-.02||Q.z>dr.z+.1)continue;
      float yy=Q.z-dc.x,f=dr.x*cp+yy*sp; vec2 o=vec2(g*(dr.y-clamp(w,.004,dr.y-.006))/f/(2.*asp*tf)+.5,(yy*cp-dr.x*sp)/f/(2.*tf)+.5); cov*=smoothstep(.25,.7,texture2D(D,o).r); if(cov<=0.)continue;
      vec3 a=lin(texture2D(C,o).rgb),b=lin(texture2D(L0,o).rgb)*w0+lin(texture2D(L1,o).rgb)*w1; vec2 N=vec2(-g*k,-q); vec3 B=dl-vec3(g*dr.y-g*w*q,dr.x+w*k,Q.z); float db=length(B),nl=max(0.,dot(N,B.xy)/db);
      b*=mix(1.,.34,smoothstep(.15,1.25,dr.w)); b+=a*vec3(1.,.62,.30)*nl*2.6/(.6+db*db)*op+(a+.03)*vec3(1.,.62,.28)*smoothstep(dr.y*.80,dr.y,w)*1.5*op*(1.-.6*smoothstep(.3,1.2,dr.w)); vec4 mm=texture2D(M,o); far=mix(far,b,cov); if(cov>.5){ fa=a; fm=vec4(mm.rg,1./(1.+t),1.); } }
    c=mix(c,far,msk); if(msk>.5&&dr.w>.004){ al=fa; m=fm; } }
  c+=vec3(1.,.64,.30)*op*.10*gap*exp(-max(0.,abs(n.x*dr.x)-gap)*2.6)*smoothstep(-.6,.2,n.y+.45); }
vec3 at(vec2 u,float b){float z=1./max(b,.017)-1.;return vec3((u-.5)*2.*vec2(asp,1.)*tf*z,-z);}
void main(){
  vec2 u=(v-.5)*cover+.5+shift; float b0=texture2D(M,u).b; u+=par*(b0-.2); vec4 m=texture2D(M,u); vec3 al=lin(texture2D(C,u).rgb);
  vec3 c=lin(texture2D(L0,u).rgb)*w0+lin(texture2D(L1,u).rgb)*w1;
  if(dr.w>=0.) door(u,m,al,c); else c+=lin(texture2D(L2,u).rgb)*w2;
  if(kf.w>.001){ vec2 f=(u-kr.xy)/(kr.zw-kr.xy); if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.){ vec2 e=smoothstep(vec2(0.),vec2(.035),f)*smoothstep(vec2(0.),vec2(.035),1.-f); vec2 g=clamp(f,.002,.998); vec3 k=mix(cell(kf.x,g),cell(kf.y,g),kf.z); float a=e.x*e.y*min(1.,kf.w);
    if(kg.z>.5){ float nz=fbm(f*vec2(9.,7.))*.75+fbm(f*31.)*.25,d=kf.w*1.5-.25-(f.x*.55+(1.-f.y)*.45)*.55-nz*.45; a=e.x*e.y*smoothstep(0.,.10,d); k+=vec3(1.,.55,.14)*smoothstep(-.02,.05,d)*smoothstep(.17,.05,d)*step(kf.w,.999)*2.2; }
    al=mix(al,min(vec3(.9),k*1.6+al*.25),a*.7); c=mix(c,k*w0.r*.35+k*w1.r*.65,a); } }
  vec3 P=at(u,m.b),n=vec3(m.rg*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); vec3 E=normalize(-P);
  for(int i=0;i<${N};i++){ if(LC[i].r+LC[i].g+LC[i].b<.002)continue; vec3 D=LP[i]-P; float d2=dot(D,D),d=sqrt(d2); D/=d; float nl=max(0.,dot(n,D)*.9+.1); 
    if(i==0&&quality>.5&&nl>0.){ float sh=1.,j=h1(gl_FragCoord.xy+time); for(int k=1;k<9;k++){ vec3 Q=mix(P,LP[0],(float(k)-1.+j)/9.5*.75+.01); vec2 q=Q.xy/(-Q.z*2.*tf*vec2(asp,1.))+.5; float zz=1./max(texture2D(M,q).b,.017)-1.,g=-Q.z-zz; if(g>.03*(-Q.z)&&g<.9)sh-=.2; } nl*=clamp(sh,.12,1.); }
    vec3 H=normalize(D+E); float s=pow(max(0.,dot(n,H)),48.)*.55; c+=LC[i]*(al*nl+s*(al*.5+.06)*nl)/(.3+d2); c+=LC[i]*.0016/(.05+pow(length(LP[i].xy/-LP[i].z-P.xy/-P.z),2.)*7.); }
  c*=ex; vec2 q=v-.5; c*=1.-vig*smoothstep(.15,.85,dot(q,q)*2.2); c=c*.72; c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(1./2.2)); c+=(h1(gl_FragCoord.xy+fract(time)*91.)-.5)*.018; gl_FragColor=vec4(c,1.); }`;
// 촛불과 큰 불꽃. kind 0: 촛불, 1: 타오르는 불
const flameV = `attribute vec4 box; attribute vec3 info; varying vec2 v; varying vec3 q; uniform vec2 scr; void main(){ v=uv; q=info; vec2 p=box.xy+(uv-vec2(.5,${'0.12'}))*box.zw; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const flameF = `precision highp float; varying vec2 v; varying vec3 q; uniform float time; ${NOISE}
void main(){ float t=time*(q.y<.5?1.:1.1)+q.x*17.; vec2 p=vec2((v.x-.5)*2.,(v.y-.12)/.88); vec3 c=vec3(0.); float al=0.;
  if(q.y<.5){ float y=p.y/.62; float sway=(fbm(vec2(t*.9,q.x*5.))-.47)*.5+(vn(vec2(t*5.,3.))-.5)*.06; p.x+=sway*max(0.,y)*max(0.,y)*.5; float h=.92+.12*vn(vec2(t*3.,9.)); y/=h; float w=.30*pow(clamp(y*1.05+.06,0.,1.),.5)*pow(clamp(1.-y,0.,1.),.62)*1.55; float d=abs(p.x)/max(w,.001); float body=smoothstep(1.,.62,d)*smoothstep(-.02,.1,y)*step(y,1.); float core=smoothstep(.8,.1,d)*smoothstep(.06,.4,y)*smoothstep(1.05,.55,y);
    c=mix(vec3(1.,.36,.06),vec3(1.,.8,.42),core)*body*(.35+.85*smoothstep(.0,.35,y)); c+=vec3(.12,.22,.9)*body*smoothstep(.22,.0,y)*.5; c+=vec3(1.,.93,.75)*core*.7; float g=length(vec2(p.x,(p.y-.3)*1.1)); c+=vec3(1.,.42,.12)*exp(-g*3.4)*.42*(.92+.16*vn(vec2(t*4.,1.))); c*=smoothstep(1.,.7,abs(v.x-.5)*2.)*smoothstep(0.,.1,v.y)*smoothstep(1.,.85,v.y); }
  else { float y=p.y,S=q.x*31.; float wob=fbm(vec2(p.x*1.2+S,y*.85-t*.95))-.48; vec2 n=vec2(p.x*2.5+S+wob*1.5*(.25+y),y*1.25-t*1.75); float f=fbm(n)*.62+fbm(n*vec2(2.7,1.5)+7.)*.38; float px=p.x+wob*.55*y; float w=1.-pow(min(1.,abs(px)*1.04),1.6);
    float h=w*.98-y*1.04+(f-.47)*(1.5+2.3*y)-smoothstep(.62,.98,y)*.9; h*=smoothstep(-.12,.12,y)*smoothstep(1.,.80,abs(p.x)); h=clamp(h*1.08,0.,1.12)*q.z; float e=smoothstep(.02,.42,h);
    c=vec3(min(1.,.25+1.45*h),min(1.,1.02*pow(h,1.55)),.50*pow(h,3.8))*e; al=e*(.38+.42*smoothstep(.2,.8,h)); c+=vec3(.05,.10,.42)*smoothstep(.20,.0,y)*smoothstep(-.1,.04,y)*w*.30*q.z; float r=length(vec2(p.x*.8,(p.y-.28)*.9)); c+=vec3(1.,.3,.05)*exp(-r*3.)*.07*q.z*smoothstep(1.,.6,abs(p.x))*smoothstep(0.,.14,v.y)*smoothstep(1.,.7,v.y); }
  gl_FragColor=vec4(c,al); }`;
const dustV = `attribute vec3 seed; uniform float time,px; uniform vec2 tip; varying float a; void main(){ vec3 s=seed; vec2 p=vec2(fract(s.x+sin(time*.07+s.z*40.)*.05+time*.004*(s.z-.5)),fract(s.y+time*.006*(.4+s.z)+cos(time*.09+s.x*30.)*.03)); a=(.10+.16*pow(.5+.5*sin(time*(.4+s.z)+s.x*50.),2.))*(1.+4.*exp(-dot(p-tip,p-tip)*26.)); gl_Position=vec4(p*2.-1.,0.,1.); gl_PointSize=px*(1.2+3.6*s.z*s.z); }`;
const dustF = 'precision mediump float; varying float a; uniform vec3 col; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(col*a*pow(max(0.,1.-d),1.6),1.); }';

// 배경 앞에 서는 것들(트롤, 디멘터, 샹들리에…): 미리 렌더링한 투명 그림
const spriteV = 'uniform vec4 box; uniform vec2 scr, piv; uniform float rot, flip; varying vec2 v; void main(){ v=vec2(flip>.5?1.-uv.x:uv.x,uv.y); vec2 p=(uv-piv)*box.zw; float c=cos(rot),s=sin(rot); p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+box.xy; gl_Position=vec4(p/scr*2.-1.,0.,1.); }';
const spriteF = `precision highp float; varying vec2 v; uniform sampler2D map; uniform vec4 fr; uniform vec2 grid; uniform vec3 tint,fog; uniform float a,mist,wave,time,melt,dpr,lum,raw; uniform vec3 SL[3],SC[3]; ${NOISE}
vec4 cell(float i,vec2 f){float c=mod(i,grid.x),r=floor(i/grid.x);return texture2D(map,vec2((c+f.x)/grid.x,1.-(r+1.-f.y)/grid.y));}
void main(){ vec2 f=v; if(wave>0.)f+=vec2(sin(f.y*9.-time*2.6)+.5*sin(f.y*17.+time*3.7),0.)*wave*(1.-f.y)*(1.-f.y); f=clamp(f,.004,.996); vec4 q=mix(cell(fr.x,f),cell(fr.y,f),fr.z); if(q.a<.004)discard; vec3 lt=vec3(0.); vec2 P=gl_FragCoord.xy/dpr; for(int i=0;i<3;i++){ vec2 D=(P-SL[i].xy)*SL[i].z; lt+=SC[i]/(.16+dot(D,D)*2.2); } lt=lum+.95*(1.-exp(-lt*.55)); vec3 c=q.rgb/q.a; c=pow(c,vec3(2.2))*tint*lt; c=mix(c,fog,mist); c=mix(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.),min(c,1.),raw); float al=q.a*a; if(melt>0.){float n=fbm(v*7.+3.);al*=smoothstep(melt*1.25-.2,melt*1.25,n+.08*(1.-melt));} if(melt<0.){float e=v.y+(fbm(v*7.+3.)-.5)*.34+melt*1.6+.40;al*=smoothstep(0.,.02,e);c=mix(c,vec3(.012,.008,.006),1.-smoothstep(.03,.17,e));c+=vec3(1.,.30,.04)*(1.-smoothstep(.015,.05,e));} gl_FragColor=vec4(pow(c,vec3(1./2.2)),al); }`;
const BLACK = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); BLACK.needsUpdate = true;
// 방마다 손에 닿는 빛: 주광(key)의 방향·색·세기, 반대편 빛(rim), 주변 반사 세기(env). w: 빛 묶음의 세기
export const LOOK = {
  hall: { key: [-.8, .5, .12, 1, .66, .36, 1.75], rim: [.5, .55, -.75, .5, .68, 1, 1.3], env: 1.5 },
  great: { key: [-.45, .85, .25, 1, .68, .36, 1.6], rim: [.55, .6, -.7, 1, .70, .42, 1.2], env: .75 },
  gate: { key: [-.85, .35, .25, 1, .60, .30, 1.9], rim: [.75, .35, -.55, 1, .58, .28, 1.4], env: 1.3 },
  lab: { key: [-.75, .35, .3, 1, .66, .34, 1.7], rim: [.6, .55, -.6, .55, .68, 1, 1.2], env: 1.3 },
  door: { key: [-.85, .4, .25, 1, .66, .36, 1.5], rim: [.75, .45, -.5, 1, .62, .32, 1.3], env: 1.2 },
  fire: { key: [-.75, .1, -.15, 1, .50, .18, 2.1], rim: [.3, .8, -.6, .72, .66, 1, 1.0], env: 1.0 },
  glasses: { key: [-.65, .7, .25, .78, .86, 1, 1.7], rim: [.6, .3, -.6, 1, .70, .42, 1.1], env: 1.2 },
  letter: { key: [-.7, .5, .3, 1, .72, .42, 1.7], rim: [.6, .5, -.6, .60, .72, 1, 1.1], env: 1.1 },
  boggart: { key: [.55, .65, .5, 1, .74, .46, 1.35], rim: [-.6, .5, -.6, .55, .66, 1, 1.0], env: 1.1 },
  scream: { key: [-.5, .7, .4, 1, .74, .48, 1.5], rim: [.6, .5, -.6, 1, .52, .38, 1.2], env: 1.1 },
  dementor: { key: [.4, .85, -.1, .52, .70, 1, 1.7], rim: [-.55, .4, -.6, .45, .64, 1, 1.5], env: 1.2 },
  troll: { key: [-.6, .6, .3, 1, .74, .44, 1.5], rim: [.65, .5, -.6, .55, .70, 1, 1.3], env: 1.1 },
  vine: { key: [.15, .5, .55, .66, .86, .82, 1.2], rim: [-.1, .2, -.8, 1, .84, .58, 1.6], env: 1.1 },
  dock: { key: [-.7, .35, .3, 1, .68, .38, 1.4], rim: [.3, .8, -.6, .5, .68, 1, 1.7], env: 1.5 },
  corr: { key: [.75, .6, .2, 1, .66, .34, 1.6], rim: [-.7, .5, -.5, .5, .68, 1, 1.5], env: 1.2 },
  green: { key: [.5, .75, .4, 1, .88, .72, 1.6], rim: [-.5, .7, -.6, .72, .66, 1, 1.3], env: 1.0 },
  forest: { key: [.2, .85, .2, .52, .70, 1, 1.4], rim: [.7, .35, -.6, 1, .66, .34, 1.5], env: 1.3 },
  camp: { key: [.45, .15, -.3, 1, .56, .24, 1.8], rim: [-.4, .8, -.5, .5, .68, 1, 1.5], env: 1.3 },
  well: { key: [-.1, .3, .9, 1, .62, .32, 1.5], rim: [.05, .9, -.5, .6, .78, 1, 1.6], env: 1.1 },
  vault: { key: [-.6, .5, .3, 1, .66, .34, 1.6], rim: [.3, .6, -.7, .6, .76, 1, 1.2], env: 1.1 },
  museum: { key: [-.2, .95, .35, 1, .84, .62, 1.8], rim: [.4, .7, -.7, .5, .66, 1, 1.3], env: 1.1 },
};

export class Stage {
  // force: 그래픽 장치 없이 프로그램으로만 그리는 브라우저에서도 3D를 쓴다(시험용). 보통은 너무 느려서 평면으로 넘긴다
  constructor(canvas, force) {
    this.cv = canvas; const R = this.R = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !force });
    R.autoClear = false; R.toneMapping = T.AgXToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.outputColorSpace = T.SRGBColorSpace;
    this.pm = new T.PMREMGenerator(R); this.rooms = {}; this.now = null; this.q = 1; this.slow = 0; this.t = 0; this.seen = 0; this.turn = 0;
    this.ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mat = new T.ShaderMaterial({ vertexShader: quadV, fragmentShader: roomF, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { L0: { value: BLACK }, L1: { value: BLACK }, L2: { value: BLACK }, C: { value: BLACK }, M: { value: BLACK }, w0: { value: V() }, w1: { value: V() }, w2: { value: V() }, cover: { value: new T.Vector2(1, 1) }, par: { value: new T.Vector2() }, shift: { value: new T.Vector2() }, asp: { value: 1.6 }, tf: { value: .38 }, res: { value: 800 }, ex: { value: 1 }, D: { value: BLACK }, dr: { value: new T.Vector4(0, 0, 0, -1) }, dc: { value: new T.Vector2() }, dl: { value: V() }, time: { value: 0 }, vig: { value: .5 }, quality: { value: 1 }, K: { value: BLACK }, kr: { value: new T.Vector4(0, 0, 1, 1) }, kf: { value: new T.Vector4() }, kg: { value: V(1, 1, 0) }, LP: { value: Array.from({ length: N }, () => V()) }, LC: { value: Array.from({ length: N }, () => V()) } } });
    this.back = new T.Scene(); this.back.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.mat));
    this.fire = new T.Scene(); this.flameMat = new T.ShaderMaterial({ vertexShader: flameV, fragmentShader: flameF, uniforms: { time: { value: 0 } }, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, toneMapped: false });      // 촛불은 빛만 더하고, 큰 불꽃은 뒤의 불꽃을 가려 혀가 보인다
    const M = 110, g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); this.box = new T.InstancedBufferAttribute(new Float32Array(M * 4), 4); this.info = new T.InstancedBufferAttribute(new Float32Array(M * 3), 3); g.setAttribute('box', this.box); g.setAttribute('info', this.info); g.instanceCount = 0; this.flames = new T.Mesh(g, this.flameMat); this.flames.frustumCulled = false; this.fire.add(this.flames);
    const dg = new T.BufferGeometry(), n = 90, a = new Float32Array(n * 3).map(() => Math.random()); dg.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); dg.setAttribute('seed', new T.BufferAttribute(a, 3)); this.dustMat = new T.ShaderMaterial({ vertexShader: dustV, fragmentShader: dustF, uniforms: { time: { value: 0 }, px: { value: 2 }, tip: { value: new T.Vector2() }, col: { value: V(1, .82, .55) } }, depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, toneMapped: false }); this.dust = new T.Points(dg, this.dustMat); this.dust.frustumCulled = false; this.fire.add(this.dust);
    this.spMat = new T.ShaderMaterial({ vertexShader: spriteV, fragmentShader: spriteF, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { raw: { value: 0 }, map: { value: BLACK }, box: { value: new T.Vector4() }, scr: { value: new T.Vector2() }, piv: { value: new T.Vector2(.5, .5) }, rot: { value: 0 }, flip: { value: 0 }, fr: { value: new T.Vector4() }, grid: { value: new T.Vector2(1, 1) }, tint: { value: V(1, 1, 1) }, fog: { value: V() }, a: { value: 1 }, mist: { value: 0 }, wave: { value: 0 }, time: { value: 0 }, melt: { value: 0 }, dpr: { value: 1 }, lum: { value: 1 }, SL: { value: [V(), V(), V()] }, SC: { value: [V(), V(), V()] } } });
    const sq = new T.Mesh(new T.PlaneGeometry(1, 1), this.spMat); sq.frustumCulled = false; this.sp = new T.Scene(); this.sp.add(sq); this.sprites = {}; this.zoom = 1; this.focus = [.5, .5];
    this.sc = new T.Scene(); this.cam = new T.PerspectiveCamera(40, 1, .02, 6); const key = this.key = new T.DirectionalLight('#fff', 1); key.castShadow = true; key.shadow.mapSize.set(1536, 1536); const s = key.shadow.camera; s.left = s.bottom = -.34; s.right = s.top = .34; s.near = .1; s.far = 2.4; key.shadow.bias = -.0004; key.shadow.normalBias = .0009; key.shadow.radius = 3.5;
    this.rim = new T.DirectionalLight('#fff', 1); this.lamp = new T.PointLight('#fff', 0, 0, 2); this.sc.add(key, key.target, this.rim, this.rim.target, this.lamp);
  }
  // 그래픽 장치가 끊기면(절전, 다른 앱에 다녀옴) 그리기를 멈추고 onlost로 알린다. 무대는 app.js가 새로 만든다
  async load() { this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.lost) return; this.lost = true; this.onlost?.(); }); this.arm = await new Arm().load(); this.sc.add(this.arm.root); return this; }
  size(W, H) { this.W = W; this.H = H; this.U = Math.min(W, H); const d = Math.min(2, devicePixelRatio || 1) * this.q; this.R.setPixelRatio(d); this.R.setSize(W, H, false); this.cam.fov = 2 * Math.atan(HALF * H / this.U) * 180 / Math.PI; this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); this.dustMat.uniforms.px.value = d * this.U / 420; }
  // 배경 한 벌을 내려받는다. 이미 받은 것은 다시 받지 않는다
  room(name) {
    return this.rooms[name] ||= (async () => {
      const u = new URL(`../assets/rooms/${name}.json`, import.meta.url), j = await (await fetch(u, { cache: 'no-cache' })).json(), f = (s, o) => texture(`rooms/${name}_${s}.webp`, { aniso: 1, data: 1, ...o });
      const [C, M, D, ...L] = await Promise.all([f('c'), f('n'), j.door ? f('d') : BLACK, ...j.sets.map(s => f(s))]); for (const t of [C, M, ...(j.door ? [D] : []), ...L]) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
      const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(`../assets/rooms/${name}_e.png`, import.meta.url).href; }).catch(() => null); let env = null, envs = null;
      if (im) { const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const c = k.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); const d = c.getImageData(0, 0, k.width, k.height).data, a = new Float32Array(d.length); for (let y = 0; y < k.height; y++) for (let x = 0; x < k.width; x++) { const i = (y * k.width + x) * 4, o = ((k.height - 1 - y) * k.width + x) * 4; for (let q = 0; q < 3; q++) { const v = (d[i + q] / 255) ** 2; a[o + q] = v / Math.max(.004, 1 - v); } a[o + 3] = 1; } const e = new T.DataTexture(a, k.width, k.height, T.RGBAFormat, T.FloatType); e.mapping = T.EquirectangularReflectionMapping; e.minFilter = e.magFilter = T.LinearFilter; e.needsUpdate = true; envs = this.pm.fromEquirectangular(e); env = envs.texture; e.dispose(); }
      return (this.live ||= {})[name] = { name, ...j, C, M, D, L, env, envs, look: LOOK[name] || LOOK.hall, used: ++this.turn };
    })().catch(e => { delete this.rooms[name]; throw e; });          // 받지 못했으면 다음에 다시 받는다
  }
  // 움직이는 부분의 그림과 투명 그림은 필요할 때 받는다
  async clip(name) { const r = await this.room(name); r.K ||= {}; for (const k of Object.keys(r.clips || {})) { const f = art(`${name}_${k}`); if (r.K[k]?.name === f) continue; const t = await texture(`rooms/${f}.webp`, { aniso: 1, data: 1 }); t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.name = f; r.K[k]?.dispose(); r.K[k] = t; } return r; }
  sprite(name) {
    return this.sprites[name] ||= (async () => { this.meta ||= fetch(new URL('../assets/rooms/sprites.json', import.meta.url), { cache: 'no-cache' }).then(r => r.json()).catch(e => { this.meta = null; throw e; }); const m = (await this.meta)[name], t = await texture(`rooms/sp_${name}.webp`, { aniso: 1, data: 1 }); t.premultiplyAlpha = true; if (m.n > 1) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } this.sprites[name].got = { ...m, t, used: this.t }; this.spare(); return this.sprites[name]?.got; })().catch(e => { console.warn(name, e); setTimeout(() => { delete this.sprites[name]; }, 3000); return null; });          // 받지 못했으면 조금 뒤에 다시 받는다
  }
  // 투명 그림이 많이 쌓이면 오래 안 쓴 것부터 그래픽 메모리에서 비운다. 휴대폰에서는 메모리가 모자라면 화면이 통째로 다시 열리기 때문이다
  spare(most = 160e6) {
    const L = Object.entries(this.sprites).filter(([, p]) => p.got && !p.got.own), size = s => s.px[0] * s.grid[0] * s.px[1] * s.grid[1] * 4; let sum = L.reduce((n, [, p]) => n + size(p.got), 0);
    for (const [k, { got }] of L.sort((a, b) => a[1].got.used - b[1].got.used)) { if (sum < most || this.t - got.used < 8) return; sum -= size(got); got.t.dispose(); delete this.sprites[k]; }
  }
  // 그때그때 그린 그림(canvas)을 투명 그림처럼 쓴다: 칠판의 분필 그림
  paint(name, cv) { const o = this.sprites[name], t = new T.CanvasTexture(cv); o?.got?.t.dispose(); t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = T.LinearFilter; const p = this.sprites[name] = Promise.resolve(); p.got = { n: 1, grid: [1, 1], px: [cv.width, cv.height], full: [cv.width, cv.height], at: [0, 0], t, own: 1 }; }
  // 느린 장면이 1.5초쯤 쌓이면 해상도를 낮춘다. 가장 낮춰도 느리면 onheavy로 알려 평면으로 바꾼다
  pace() {
    const n = performance.now(), ms = Math.min(250, n - (this.last ?? n)); this.last = n; if (!ms || this.hold) return;
    this.slow = ms > 30 ? this.slow + ms : Math.max(0, this.slow - ms * 3); if (this.slow < 1500) return; this.slow = 0;
    if (this.q > .5) { this.q *= ms > 80 ? .6 : .8; if (this.q < .7) this.key.castShadow = false; this.due = true; } else if (ms > 60) { this.hold = true; this.onheavy?.(); }
  }
  async enter(name) { this.want = name; if (this.lost) return; const r = await this.clip(name); if (this.want !== name || this.now === r) return; this.now = r; r.used = ++this.turn; this.trim(); const u = this.mat.uniforms; u.C.value = r.C; u.M.value = r.M; for (let i = 0; i < 3; i++) u['L' + i].value = r.L[i] || BLACK; u.asp.value = r.aspect; u.tf.value = Math.tan(r.fov * Math.PI / 360); this.sc.environment = r.env; this.seen = 0; }
  // 오래 안 쓴 배경은 그래픽 메모리에서 비운다. 다시 필요하면 새로 받는다(파일은 브라우저가 갖고 있다)
  trim(keep = 5) { const old = Object.values(this.live).filter(r => r !== this.now && r.name !== this.want).sort((a, b) => b.used - a.used).slice(keep - 1); for (const r of old) { for (const t of [r.C, r.M, r.D, ...r.L, r.envs, ...Object.values(r.K || {})]) if (t && t !== BLACK) t.dispose(); delete this.rooms[r.name]; delete this.live[r.name]; } }
  // 화면 위치를 배경 그림 속 위치와 방향으로 바꾼다
  cover() { const a = this.now?.aspect || 1.6, k = this.W / this.H, z = 1 / this.zoom; return k > a ? [z, a / k * z] : [k / a * z, z]; }
  bg(x, y, z) { const [cx, cy] = this.cover(), u = this.mat.uniforms, s = u.shift.value, t = u.tf.value; return V(((x / this.W - .5) * cx + s.x) * 2 * u.asp.value * t * z, ((.5 - y / this.H) * cy + s.y) * 2 * t * z, -z); }
  pic(u, v) { const [cx, cy] = this.cover(), s = this.mat.uniforms.shift.value; return { x: ((u - .5 - s.x) / cx + .5) * this.W, y: (.5 - (v - .5 - s.y) / cy) * this.H }; }
  tip(x, y, z = DEPTH) { const k = HALF * 2 * z / this.U; return V((x - this.W / 2) * k, (this.H / 2 - y) * k, -z); }
  // p: { name, x, y(화면 px), h(높이 px), f(몇 번째 장), loop, rot, a, flip, piv:[x,y], full, stretch, tint, lum, raw(그림의 색 그대로: 불꽃), lit, fog, mist, wave, melt(0~1 얼룩지며 사라짐, 0~-1 아래에서부터 타 올라감) }
  // full: 높이와 기준점을 여백까지 포함한 원래 그림으로 잰다(장마다 크기가 다른 묶음을 맞출 때)
  put(p, o) {
    const s = this.sprites[p.name]?.got; if (!s) { this.sprite(p.name); return; } s.used = this.t; const u = this.spMat.uniforms, n = s.n, f = p.loop ? ((p.f % n) + n) % n : clamp(p.f || 0, 0, n - 1), i = Math.floor(f), k = p.h / (p.full ? s.full[1] : s.px[1]); let [a, b] = p.piv || [.5, .5]; if (p.full) { a = (a * s.full[0] - s.at[0]) / s.px[0]; b = 1 - ((1 - b) * s.full[1] - s.at[1]) / s.px[1]; if (p.flip) a = 1 - a; }
    u.map.value = s.t; u.grid.value.set(...s.grid); u.fr.value.set(i, p.loop ? (i + 1) % n : Math.min(n - 1, i + 1), f - i, 0); u.box.value.set(p.x, this.H - p.y, p.stretch || k * s.px[0], k * s.px[1]); u.scr.value.set(this.W, this.H); u.piv.value.set(a, b); u.rot.value = p.rot || 0; u.flip.value = p.flip ? 1 : 0; u.a.value = (p.a ?? 1) * this.seen; u.mist.value = p.mist || 0; u.fog.value.set(...(p.fog || [0, 0, 0])); u.wave.value = p.wave || 0; u.melt.value = p.melt || 0; u.time.value = this.t % 1000; u.dpr.value = this.R.getPixelRatio();
    u.lum.value = p.lum ?? 1; u.raw.value = p.raw ? 1 : 0; u.tint.value.set(...(p.tint || [1, 1, 1])); for (let i = 0; i < 3; i++) { const l = o.lights[i]; if (l && l.pow > .01) { const c = rgb(l.col), q = l.pow * (p.lit ?? .5); u.SL.value[i].set(l.x, this.H - l.y, 1 / this.U); u.SC.value[i].set(c[0] * q, c[1] * q, c[2] * q); } else u.SC.value[i].set(0, 0, 0); } this.R.render(this.sp, this.ortho);
  }
  // o: { tip:{x,y}, wand, arm, pose, lights:[{x,y,z,col,pow}], w:[..], ex, blaze:[{x,y,w,h,s,a,top(그림보다 앞)}] }
  frame(o, dt) {
    if (this.lost) return; if (this.due) { this.due = false; this.size(this.W, this.H); }          // 크기를 바꾸면 그림이 지워지므로 그리기 직전에 한다
    const { R, W, H } = this, r = this.now; this.t += dt; const t = this.t, u = this.mat.uniforms; R.clear(); this.seen = Math.min(1, this.seen + dt * 1.6);
    const px = o.tip.x, py = o.tip.y, fl = 1 + .07 * Math.sin(t * 9.1) * Math.sin(t * 3.7) + .05 * Math.sin(t * 17.3 + 1) + .04 * Math.sin(t * 5.3), look = r?.look || LOOK.hall;
    if (r) {
      const lw = look.w || [1, 1, 1], w = (o.w || [1, 1, 1]).map((v, i) => v * lw[i]), f = r.sets.map(s => s.startsWith('fire') ? fl : 1); for (let i = 0; i < 3; i++) u['w' + i].value.setScalar(r.sets[i] ? w[i] * f[i] : 0);
      u.cover.value.set(...this.cover()); const sx = this.calm ? 0 : (px / W - .5), sy = this.calm ? 0 : (.5 - py / H); this.sway ||= { x: 0, y: 0 }; const k = 1 - Math.exp(-dt * 2.2); const id = this.calm ? 0 : 1; this.sway.x += (sx + Math.sin(t * .23) * .25 * id - this.sway.x) * k; this.sway.y += (sy + Math.sin(t * .31) * .2 * id - this.sway.y) * k; u.par.value.set(this.sway.x * .03, this.sway.y * .022); { const [cx, cy] = [u.cover.value.x, u.cover.value.y], k = 1 - 1 / this.zoom, lim = (v, c) => clamp(v, -(1 - c) / 2, (1 - c) / 2); u.shift.value.set(lim((this.focus[0] - .5) * k + this.sway.x * .012, cx), lim((this.focus[1] - .5) * k + this.sway.y * .012, cy)); }
      { const c = o.clip, K = c && r.K?.[c.name], m = K && r.clips[c.name]; if (m && c.a !== 0) { const n = m.n, f = c.loop ? ((c.f % n) + n) % n : clamp(c.f, 0, 1) * (n - 1), i = Math.floor(f); u.K.value = K; u.kr.value.set(...m.crop); u.kg.value.set(m.grid[0], m.grid[1], c.wipe ? 1 : 0); u.kf.value.set(i, c.loop ? (i + 1) % n : Math.min(n - 1, i + 1), f - i, c.a ?? 1); } else u.kf.value.w = 0; }
      { const d = r.door; if (d) { u.D.value = r.D; u.dr.value.set(d.y, d.w, d.h, clamp(o.door || 0) * 1.47); u.res.value = this.cv.height / u.cover.value.y; u.dc.value.set(...d.cam); u.dl.value.set(...d.L); } else u.dr.value.w = -1; } u.time.value = t % 1000; u.ex.value = (o.ex ?? 1) * this.seen; u.vig.value = o.vig ?? .55; u.quality.value = this.q > .7 ? 1 : 0;
      for (let i = 0; i < N; i++) { const l = o.lights[i]; if (l && l.pow > .002) { u.LP.value[i].copy(this.bg(l.x, l.y, l.z || 1.5)); const c = rgb(l.col); u.LC.value[i].set(c[0] * l.pow, c[1] * l.pow, c[2] * l.pow); } else u.LC.value[i].set(0, 0, 0); }
      R.render(this.back, this.ortho);
      let n = 0; const B = this.box.array, I = this.info.array, put = (x, y, w, h, s, k, a) => { if (n > 109) return; B.set([x / W, 1 - y / H, w / W, h / H], n * 4); I.set([s, k, a], n * 3); n++; };
      const ih = H / u.cover.value.y; r.flames.forEach(([fx, fy, fh, z], i) => { const e = 1 / (1 + z), p = this.pic(fx - u.par.value.x * (e - .2), fy - u.par.value.y * (e - .2)), h = fh * ih * 2.3; put(p.x, p.y + h * .02, h * .9, h, (i * .37) % 1, 0, (o.w?.[r.sets.indexOf('fire')] ?? 1) > .3 ? 1 : 0); });
      for (const b of o.blaze || []) if (!b.top) put(b.x, b.y, b.w, b.h, b.s, 1, b.a ?? 1);
      this.flames.geometry.instanceCount = n; this.box.needsUpdate = this.info.needsUpdate = true; this.flameMat.uniforms.time.value = t % 1000; this.dustMat.uniforms.time.value = t; this.dustMat.uniforms.tip.value.set(px / W, 1 - py / H); R.render(this.fire, this.ortho);
      for (const p of o.sprites || []) this.put(p, o);
      const front = (o.blaze || []).filter(b => b.top); if (front.length) { n = 0; for (const b of front) put(b.x, b.y, b.w, b.h, b.s, 1, b.a ?? 1); this.flames.geometry.instanceCount = n; this.box.needsUpdate = this.info.needsUpdate = true; this.dust.visible = false; R.render(this.fire, this.ortho); this.dust.visible = true; }          // 그림 앞에서 타는 불
    }
    if (this.arm && o.arm !== false) {
      const A = this.arm, p = o.pose, tip = p ? V(...p.tip) : this.tip(px, py); A.dress(o.wand); A.only(o.only); A.place(tip, p ? p.pivot : { x: .135, y: -.29, z: -.17 }, p?.still ? 9 : dt, p?.roll ?? -.2);
      const [kx, ky, kz, a, b, c, i] = look.key, [rx, ry, rz, d, e, g, j] = look.rim, at = tip.clone().add(V(.08, -.12, .16)), dim = o.dim ?? 1; this.key.target.position.copy(at); this.key.position.copy(at).add(V(kx, ky, kz).normalize().multiplyScalar(1.1)); this.key.color.setRGB(a, b, c); this.key.intensity = i * fl * dim * (o.key ?? 1); this.rim.target.position.copy(at); this.rim.position.copy(at).add(V(rx, ry, rz)); this.rim.color.setRGB(d, e, g); this.rim.intensity = j * dim; this.sc.environmentIntensity = look.env * dim;
      const l = o.lights[0]; this.lamp.position.copy(tip).add(V(0, .006, .02)); if (l) { this.lamp.color.setRGB(...rgb(l.col)); this.lamp.intensity = l.pow * .055; } else this.lamp.intensity = 0;
      if (o.vines || this.vines) { if (!this.vines) { this.vines = 1; import('./vines.js').then(m => { this.vines = new m.Vines(this.arm); this.sc.add(this.vines.root); }).catch(() => { setTimeout(() => { this.vines = null; }, 5000); }); } else this.vines.step?.(o.vines ?? 0, t, dt, tip, this); }
      this.exhibit(o.show, o.wand, t); R.clearDepth(); R.render(this.sc, this.cam);
    }
    // 느린 기기에서는 해상도를 낮춘다
    this.pace();
  }
  // 지팡이를 하나 더, 크게 띄워 천천히 돌린다. show: { x, y(가운데, px), len(px), rot }
  exhibit(e, w, t) {
    if (!e) { if (this.shown) { this.sc.remove(this.shown); this.shown = null; this.showKey = ''; } return; } const key = ['wood', 'body', 'grip', 'metal', 'glow'].map(k => w[k]).join();
    if (key !== this.showKey) { this.showKey = key; if (this.shown) this.sc.remove(this.shown); const g = this.arm.make(w); this.shown = new T.Group(); this.spin = new T.Group(); g.position.y = -LEN / 2; this.spin.add(g); this.shown.add(this.spin); this.sc.add(this.shown); }
    const z = LEN * this.U / (e.len * 2 * HALF), p = this.tip(e.x, e.y, z); this.shown.position.copy(p); this.shown.rotation.set(.12 * Math.sin(t * .4), 0, e.rot); this.spin.rotation.y = t * .5;
  }
  // 벨벳을 깐 상자에 놓인 지팡이 그림. 한 번 그린 것은 다시 쓴다(최근 것 서른 장)
  thumb(w, W2 = 300, H2 = 120) {
    const key = ['wood', 'body', 'grip', 'metal', 'glow'].map(k => w[k]).join(); const had = (this.thumbs ||= new Map()).get(key); if (had) return had; if (!this.arm) return '';
    const R = this.R, d = 2, sc = this.tsc ||= (() => { const s = new T.Scene(), t = this.arm.robe.map.clone(), n = this.arm.robe.normalMap.clone(); for (const q of [t, n]) { q.repeat.set(7, 3); q.needsUpdate = true; } const pg = new T.PlaneGeometry(.9, .4, 150, 66), q = pg.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), a = x * .5 + y; q.setZ(i, .0052 * Math.sin(a * 62 + Math.sin(x * 19) * 1.3) * Math.min(1, Math.abs(y + x * .12) * 26) + .0022 * Math.sin(x * 47 - y * 31)); } pg.computeVertexNormals(); const p = new T.Mesh(pg, new T.MeshPhysicalMaterial({ color: '#8a1a2c', map: t, normalMap: n, normalScale: new T.Vector2(.9, .9), roughness: .8, sheen: 1, sheenRoughness: .4, sheenColor: new T.Color('#e0506a') })); p.position.z = -.0125; p.receiveShadow = true; s.add(p); const k = new T.DirectionalLight('#ffdcae', 3.4); k.position.set(-.35, .5, .55); k.castShadow = true; k.shadow.mapSize.set(1024, 512); const c = k.shadow.camera; c.left = -.25; c.right = .25; c.top = .15; c.bottom = -.15; c.near = .1; c.far = 2; k.shadow.radius = 4; k.shadow.bias = -.0004; const r = new T.DirectionalLight('#9db8ff', .9); r.position.set(.5, -.3, .4); s.add(k, k.target, r); return s; })(), cam = this.tcam ||= new T.OrthographicCamera(-.2, .2, .08, -.08, .1, 2);
    cam.position.z = 1; sc.environment = this.sc.environment; sc.environmentIntensity = 1.1; const g = this.arm.make(w), h = new T.Group(); h.add(g); g.position.y = -(LEN - .01) / 2; h.rotation.z = Math.PI / 2 - .12; h.rotation.x = .05; sc.add(h);
    const old = R.getPixelRatio(); R.setPixelRatio(1); if (this.cv.width < W2 * d || this.cv.height < H2 * d) R.setSize(Math.max(this.cv.width, W2 * d), Math.max(this.cv.height, H2 * d), false);          // 화면이 그림보다 작으면 그리는 동안만 늘린다
    R.setViewport(0, 0, W2 * d, H2 * d); R.setScissor(0, 0, W2 * d, H2 * d); R.setScissorTest(true); R.clear(); R.render(sc, cam); R.setScissorTest(false);
    const n = document.createElement('canvas'); n.width = W2 * d; n.height = H2 * d; n.getContext('2d').drawImage(this.cv, 0, this.cv.height - H2 * d, W2 * d, H2 * d, 0, 0, W2 * d, H2 * d); sc.remove(h); R.setPixelRatio(old); R.setSize(this.W, this.H, false); const u = n.toDataURL('image/webp', .86); this.thumbs.set(key, u); if (this.thumbs.size > 30) this.thumbs.delete(this.thumbs.keys().next().value); return u;
  }
}

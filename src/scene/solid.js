// Loads packed meshes and draws them with one material: baked light, haze-grey paint, rust, cutaway and construction animation.
import * as THREE from 'three'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'; import { COMMON, FCOMMON, U } from './glsl.js';
export async function loadMesh(url, onBytes) {
  await MeshoptDecoder.ready; const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status); let buf;
  if (res.body && onBytes) { const rd = res.body.getReader(), parts = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes(value.length); } buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; } } else buf = new Uint8Array(await res.arrayBuffer());
  const hl = new DataView(buf.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + hl))), a = 4 + hl, v = new Uint8Array(h.v * 16), ix = new Uint8Array(h.i * 4);
  MeshoptDecoder.decodeVertexBuffer(v, h.v, 16, buf.subarray(a, a + h.vb)); MeshoptDecoder.decodeIndexBuffer(ix, h.i, 4, buf.subarray(a + h.vb, a + h.vb + h.ib));
  const n = h.v, P = new Uint16Array(n * 4), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), dv = new DataView(v.buffer);
  for (let i = 0; i < n; i++) { const o = i * 16; for (let k = 0; k < 4; k++) P[i * 4 + k] = dv.getUint16(o + k * 2, true); for (let k = 0; k < 4; k++) { N[i * 4 + k] = v[o + 8 + k]; C[i * 4 + k] = v[o + 12 + k]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('aPos', new THREE.BufferAttribute(P, 4)); g.setAttribute('aNor', new THREE.BufferAttribute(N, 4)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix.buffer), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); g.userData = h; return g;
}
// Split a long mesh into slices along the ship so the ones off screen are skipped.
export function slices(g, n = 14) {
  const P = g.attributes.aPos.array, I = g.index.array, { min, scale } = g.userData, T = I.length / 3, bin = new Uint8Array(T), cnt = new Uint32Array(n + 1); let lo = 65535, hi = 0; for (let i = 0; i < P.length; i += 4) { if (P[i] < lo) lo = P[i]; if (P[i] > hi) hi = P[i]; } const w = (hi - lo + 1) / n;
  for (let t = 0; t < T; t++) { const b = Math.min(n - 1, Math.floor((P[I[t * 3] * 4] - lo) / w)); bin[t] = b; cnt[b + 1]++; } for (let b = 0; b < n; b++) cnt[b + 1] += cnt[b]; const at = cnt.slice(), out = new Uint32Array(I.length); for (let t = 0; t < T; t++) { const o = at[bin[t]]++ * 3; out[o] = I[t * 3]; out[o + 1] = I[t * 3 + 1]; out[o + 2] = I[t * 3 + 2]; }
  const list = []; for (let b = 0; b < n; b++) { const c = (cnt[b + 1] - cnt[b]) * 3; if (!c) continue; const s = new THREE.BufferGeometry(), a = [65535, 65535, 65535], z = [0, 0, 0]; for (const k of ['aPos', 'aNor', 'aCol']) s.setAttribute(k, g.attributes[k]); const ix = out.subarray(cnt[b] * 3, cnt[b] * 3 + c); for (let i = 0; i < c; i++) for (let k = 0; k < 3; k++) { const v = P[ix[i] * 4 + k]; if (v < a[k]) a[k] = v; if (v > z[k]) z[k] = v; } s.setIndex(new THREE.BufferAttribute(ix.slice(), 1)); const c0 = a.map((v, k) => min[k] + (v + z[k]) / 2 * scale), r = Math.hypot(...a.map((v, k) => (z[k] - v) / 2 * scale)); s.boundingSphere = new THREE.Sphere(new THREE.Vector3(...c0), r); s.userData = g.userData; list.push(s); } return list;
}
const VERT = /* glsl */`
attribute vec4 aPos,aNor,aCol;uniform vec3 uMin;uniform float uScale;uniform vec4 uPart[18];uniform float uBuild;
#ifdef LIV
uniform vec3 uFoldP;uniform float uWing,uHook;varying vec3 vP,vL;
#endif
#ifdef RIG
uniform mat4 uRig[20];
#endif
#ifdef EXPL
uniform vec4 uExpl;
#endif

varying vec3 vW,vN,vC,vO;varying vec3 vK; // vK: ao, material, part
#ifdef BUILD
varying float vHeat;
float order(float id){if(id>61.5)return .955;if(id>60.5)return .90;if(id>59.5)return .36;float t=floor(id/13.),c=mod(id,13.);return t*.225+(c>5.?2.*(c-5.)-1.:2.*(5.-c))*.016;}
#endif
void main(){float am=aPos.w;float mt=floor(am/256.);vK=vec3((am-mt*256.)/255.,mt,floor(aCol.w*255.+.5));vC=aCol.rgb;vec3 p=aPos.xyz*uScale+uMin,n=normalize(aNor.xyz);vO=p;
  #ifdef PARTS
  int id=int(vK.z);if(id>0&&id<18){vec4 q=uPart[id];float c=cos(q.w),s=sin(q.w);vec3 r=p-q.xyz;if(id<5)p.y+=q.w;else if(id<9){p=vec3(c*r.x-s*r.y,s*r.x+c*r.y,r.z)+q.xyz;n=vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);}else if(id<12){p=vec3(c*r.x+s*r.z,r.y,-s*r.x+c*r.z)+q.xyz;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);}else if(id<16){p=vec3(r.x,c*r.y-s*r.z,s*r.y+c*r.z)+q.xyz;n=vec3(n.x,c*n.y-s*n.z,s*n.y+c*n.z);}}
  #endif
  #ifdef SPIN // rotors and propellers on aircraft: parts 1..4 spin about their stored axis
  int id=int(vK.z);if(id>0&&id<9){vec4 q=uPart[id];float c=cos(q.w),s=sin(q.w);vec3 r=p-q.xyz;if(id==4){p=vec3(c*r.x-s*r.y,s*r.x+c*r.y,r.z)+q.xyz;n=vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);}else if(id<5){p=vec3(r.x,c*r.y-s*r.z,s*r.y+c*r.z)+q.xyz;n=vec3(n.x,c*n.y-s*n.z,s*n.y+c*n.z);}else{p=vec3(c*r.x+s*r.z,r.y,-s*r.x+c*r.z)+q.xyz;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);}}
  #endif
  #ifdef RIG // working models: one matrix per part
  {int rid=int(vK.z);if(rid<20){p=(uRig[rid]*vec4(p,1.)).xyz;n=normalize(mat3(uRig[rid])*n);}}
  #endif
  #ifdef EXPL // pull the ship apart along her building-block seams
  if(uExpl.w>0.){float id=aNor.w,t=floor(id/13.),c=mod(id,13.);t=max(t,1.);if(id>61.5)t=5.1;else if(id>60.5)t=4.;else if(id>59.5)t=.45;p.y+=(t-1.)*uExpl.x;p.x-=(c-6.)*uExpl.y;}
  #endif
  #ifdef LIV // folding wing panels; markings always follow the unfolded shape
  vP=p;vL=n;int fid=int(vK.z);if(fid==24){float c=cos(uHook),s=sin(uHook);vec2 r=p.xy-vec2(-6.4,1.78);p.xy=vec2(c*r.x-s*r.y,s*r.x+c*r.y)+vec2(-6.4,1.78);}if(fid==20||fid==23){float sd=p.z<0.?-1.:1.;vec2 r=vec2(p.y-uFoldP.x,p.z*sd-uFoldP.y),m2=vec2(n.y,n.z*sd);
    #ifdef FOLDED
    float a=uFoldP.z,c=cos(a),s=sin(a);vP.y=uFoldP.x+r.x*c-r.y*s;vP.z=sd*(uFoldP.y+r.x*s+r.y*c);vL.y=m2.x*c-m2.y*s;vL.z=sd*(m2.x*s+m2.y*c);
    #else
    float a=uFoldP.z*uWing,c=cos(a),s=sin(a);p.y=uFoldP.x+r.x*c+r.y*s;p.z=sd*(uFoldP.y+r.y*c-r.x*s);n.y=m2.x*c+m2.y*s;n.z=sd*(m2.y*c-m2.x*s);
    #endif
  }
  #endif
  #ifdef CREW // signalling arms
  if(int(vK.z)==8){float ph=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7,q=sin(uTime*3.2+ph)*.32*step(.3,fract(ph));vec2 r=p.yx-vec2(1.38,0.);float c=cos(q),s=sin(q);p.yx=vec2(c*r.x-s*r.y,s*r.x+c*r.y)+vec2(1.38,0.);}
  #endif
  #ifdef BUILD
  vHeat=0.;if(uBuild<1.){float o=order(aNor.w),t=clamp((uBuild-o*.93)/.0165,0.,1.);if(t<=0.){gl_Position=vec4(2.,2.,2.,0.);return;}float e=smoothstep(0.,1.,t);p.y+=(1.-e)*44.;vHeat=t<1.?0.:exp(-(uBuild-o*.93-.0165)*24.);}
  #endif
  vec4 w=vec4(p,1.);vec3 nn=n;
  #ifdef USE_INSTANCING
  w=instanceMatrix*w;nn=mat3(instanceMatrix)*nn;
  #ifdef USE_INSTANCING_COLOR
  if(vK.y>12.5)vC=instanceColor;
  #endif
  #endif
  w=modelMatrix*w;vN=normalize(mat3(modelMatrix)*nn);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
}`;
const CLIP = `if(vW.z<uCut||vW.y<uClipY)discard;`;
const BAYS = `if(mt==6&&vO.y>8.&&vO.y<15.&&abs(vO.z)>20.5&&vO.x<30.){for(int i=0;i<12;i++){vec4 b=uBays[i];if(b.w*vO.z<=0.)continue;vec2 c=vec2((b.x+b.y)*.5,b.z),h=vec2((b.y-b.x)*.5,abs(b.w));vec2 d=abs(vO.xy-c)-h+.5;if(length(max(d,0.))<.5&&max(d.x,d.y)<.5)discard;}}`;
const FRAG = /* glsl */`
varying vec3 vW,vN,vC,vO,vK;uniform sampler2D uDeck,uNoise;uniform float uIndoor,uHi,uInk,uDim;uniform vec3 uHiCol;uniform vec4 uBays[12];
#ifdef PICK
uniform float uPickId;
#endif
uniform float uBurn,uSodium,uSteam,uFlowT,uFlowOn,uHeat;uniform vec2 uSel;uniform vec3 uSelBg;
#ifdef BUILD
varying float vHeat;
#endif
#ifdef LIV
uniform sampler2D uLiv;uniform vec4 uLivA;uniform vec2 uLivF;varying vec3 vP,vL;
vec4 livery(){float w=uLivA.y-uLivA.x,u=(vP.x-uLivA.x)/w;vec3 q=normalize(vL);float top=smoothstep(.60,.74,abs(q.y));vec4 a=vec4(0.),b=vec4(0.);if(top>.01)a=texture2D(uLiv,vec2(u,clamp((uLivA.z+vP.z)/(2.*uLivA.z),.002,.998)*uLivF.x));if(top<.99){float v=clamp((uLivA.w-vP.y)/uLivA.w,.004,.996);b=q.z<0.?texture2D(uLiv,vec2(1.-u,uLivF.x+v*(uLivF.y-uLivF.x))):texture2D(uLiv,vec2(u,uLivF.y+v*(1.-uLivF.y)));}vec4 c=mix(b,a,top);return c;}
#endif
float seam(float x,float w){float f=abs(fract(x)-.5);return smoothstep(.5-w,.5,f);}
void main(){${CLIP}
  float ao=vK.x;int mt=int(vK.y+.5);
  #ifdef GROUND // baked contact shadow under aircraft, people and vehicles
  if(mt!=15)discard;gl_FragColor=vec4(0.,0.,0.,clamp((1.-ao)*1.08-.03,0.,.86)*(1.-uUnder));return;
  #else
  if(mt==15)discard;
  #endif
  #ifdef PICK
  if(mt==16||mt==18||mt==12&&PICK<0)discard;gl_FragColor=vec4(vW,vK.z+uPickId*256.);return;
  #endif
  #ifdef SHEER // glass casings and water in the working models
  if(mt!=16&&mt!=18)discard;{vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float nv=abs(dot(N,V)),f=pow(1.-nv,2.4);vec3 b=vC*vC;if(mt==16){gl_FragColor=vec4(b*(.35+.9*ambient(vec3(0.,1.,0.)))*uSelBg.b*1.2,.045+.40*f);}else{vec3 R=reflect(-V,N);gl_FragColor=vec4(b*(.55+.5*ambient(N))+sky(vec3(R.x,abs(R.y),R.z),2.)*(.03+.5*f*f),.62);}return;}
  #else
  if(mt==16||mt==18)discard;
  #endif
  #ifdef CLEAR // see-through canopies are drawn on their own, after everything solid
  if(mt==12)discard;
  #endif
  #ifdef GLASS
  if(mt!=12)discard;{vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;float f=.045+.955*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N),H=normalize(uSunDir+V);vec3 e=sky(vec3(R.x,abs(R.y),R.z),1.2)*f+uSunCol*(pow(max(dot(N,H),0.),900.)*60.+pow(max(dot(N,H),0.),90.)*.5)*shadowAt(vW+N*.12,.0011);vec3 tint=vC*vC*ambient(N)*.6;float a=mix(.34,.97,f);gl_FragColor=vec4(fogged((e+tint*a)/a,vW),a);return;}
  #endif
  #ifdef HULLPAINT
  ${BAYS}
  #endif
vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vN);bool back=gl_FrontFacing==(uMirror>.5);if(back)N=-N;float dist=length(cameraPosition-vW);
  vec3 alb=vC*vC;float rough=.62,metal=0.;vec3 emi=vec3(0.);vec3 p=vO;float fine=smoothstep(420.,60.,dist);
  
  #ifdef AIRFRAME
  if(mt==0||mt==7){float g=vnoise(p*vec3(1.3,2.,2.)),h=vnoise(p*vec3(.7,6.,6.));alb*=.88+.17*g+.09*(h-.5);rough=.44+.2*g;
    #ifdef LIV
    int pid=int(vK.z);if(pid==0||pid==20){vec4 t=livery();vec3 k=t.rgb/max(t.a,.004);alb=mix(alb,k*k,t.a);rough+=t.a*.12;}
    #endif
    mt=99;}
  #endif
  if(mt==0||mt==6){ // painted steel
    float n1=vnoise(p*vec3(.12,.2,.12)),n2=vnoise(p*vec3(1.1,.9,1.1)),n3=vnoise(vec3(p.x*1.7,p.y*.12,p.z*1.7));alb*=.90+.16*n1+.07*(n2-.5)+.07*(n3-.5);rough=.55+.2*n2;
    #ifdef HULLPAINT
    bool side=abs(N.y)<.86;if(side&&mt==6){float sx=seam(p.x/9.2,.004),sy=seam(p.y/2.55+.18,.012);alb*=1.-.16*max(sx,sy)*smoothstep(700.,90.,dist);
      // oil-canning of thin plate between frames
      float w=sin(p.x*2.06)*sin(p.y*1.23+.6);N=normalize(N+vec3(cos(p.x*2.06),0.,0.)*.012*w*fine);
      // rust weeping from scuppers and the waterline
      float c=floor(p.x/6.5),h=hash1(vec2(c,sign(p.z)*3.+2.)),cx=(c+.2+.6*hash1(vec2(c,9.)))*6.5;float yt=mix(3.2,5.3,h);float str=exp(-pow((p.x-cx)/(.16+.38*h),2.))*smoothstep(yt,yt-.25,p.y)*smoothstep(-.4,yt-.4,p.y)*step(.42,h);float str2=smoothstep(.70,.86,vnoise(vec3(p.x*2.3,p.y*.10,3.)))*smoothstep(8.,1.,p.y)*.55;float ru=clamp((str*.95+str2*.5)*(.55+.6*n2),0.,.9)*step(.4,p.y);alb=mix(alb,vec3(.23,.085,.03),ru*.72);
      alb*=1.-.10*smoothstep(2.2,.9,p.y)*step(.4,p.y);}
    if(mt==6){if(p.y<.85&&p.y>-1.0){alb=vec3(.018,.019,.021);rough=.45;}else if(p.y<=-1.0){alb=mix(vec3(.165,.038,.028),vec3(.10,.035,.028),n1)*(.82+.35*n2);rough=.72;}}
    #endif
  }else if(mt==1){
    vec2 uv=vec2((166.42-p.x)/332.84,(p.z+41.)/82.);vec3 t=texture2D(uDeck,uv).rgb;float g=vnoise(p*6.)*.5+vnoise(p*17.)*.5;alb=vec3(.050,.051,.053)*(.45+1.1*t.b)*mix(1.,.72+.56*g,fine);float wear=.80+.25*vnoise(p*vec3(1.4,1.,1.4))-.35*smoothstep(.55,.8,vnoise(p*vec3(.5,1.,2.4)));alb=mix(alb,vec3(.60,.60,.575),clamp(t.r*wear,0.,1.));alb=mix(alb,vec3(.55,.33,.045),clamp(t.g*wear,0.,1.));rough=mix(.86,.70,t.b*.6);
    float nr=smoothstep(120.,26.,dist);if(nr>.01){vec2 q=p.xz/1.83,c=(fract(q)-.5)*1.83;float r=length(c),aa=max(fwidth(r),.006);float cup=smoothstep(.135+aa,.135-aa,r),rim=smoothstep(.028+aa,.0,abs(r-.145)),bar=smoothstep(.020+aa,.020-aa,min(abs(c.x),abs(c.y)))*cup;alb=mix(alb,vec3(.010,.010,.011),cup*nr*.92);alb=mix(alb,vec3(.20,.19,.17),max(rim*.45,bar)*nr);
      float se=max(smoothstep(.02+fwidth(p.x),0.,abs(fract(p.x/7.32)-.5)*7.32),smoothstep(.02+fwidth(p.z),0.,abs(fract(p.z/2.44+.25)-.5)*2.44));alb*=1.-.28*se*nr;
      float st=smoothstep(.62,.9,vnoise(vec3(p.x*.9,2.,p.z*1.6)))*smoothstep(.45,.8,vnoise(p*vec3(3.1,1.,2.7)));alb*=1.-.45*st*nr;rough=mix(rough,.38,st*.8*nr);
      float gr=vnoise(p*31.)*.6+vnoise(p*61.)*.4;alb*=mix(1.,.62+.78*gr,smoothstep(40.,8.,dist));N=normalize(N+vec3(gr-.5,0.,vnoise(p*47.+9.)-.5)*.5*smoothstep(30.,6.,dist));}
  }else if(mt==2){rough=.06;metal=0.;alb=vec3(.006,.012,.011);emi=(vec3(.10,.62,.46)*.5+vec3(.9,.5,.2)*.12)*uNight*.5*(.5+.5*vnoise(p*vec3(.5,.7,.5)));
  }else if(mt==3){emi=alb*mix(.12,5.2,uNight);alb*=.75;
    #ifdef RIG
    emi=vC*vC*vec3(1.,.72,.42)*uHeat*(3.2+.7*sin(uTime*9.+vO.x*31.+vO.z*17.));alb=mix(vec3(.16,.15,.14),alb,uHeat);
    #endif
  }else if(mt==4){rough=.42;metal=.75;
  }else if(mt==5){rough=.75;
  }else if(mt==7){rough=.38;alb*=.93+.1*vnoise(p*.8);
  }else if(mt==12){rough=.07;alb=vec3(.016,.017,.014);metal=.0;
  }else if(mt==11){rough=.6;emi=vec3(1.,.36,.08)*uBurn*7.;alb*=.3;
  }else if(mt==14){float w=fract(p.x*.055+p.y*.09+p.z*.02+uTime*.42);emi=alb*(.55+2.6*uSteam*(.25+smoothstep(.55,1.,w)*smoothstep(1.,.97,w)*2.2));alb*=.4;
  }else if(mt==17){float w=fract(ao*40./2.6-uFlowT);w=smoothstep(0.,.62,w)*smoothstep(1.,.80,w);emi=alb*mix(.34,.16+.92*w,uFlowOn);alb*=.42;ao=1.;rough=.35;
  }else if(mt==13){rough=.9;
  }else if(mt==10){rough=.30;metal=1.;alb=mix(alb,vec3(.10,.12,.09),.25*vnoise(p*3.));}
  vec3 col;
  if(mt==8||mt==9||mt==14||uIndoor>.5){ // compartments: lit by their own fixtures, baked offline
    float l=ao;vec3 warm=mix(vec3(1.,.56,.22),vec3(1.,.86,.66),uGlow);warm=mix(warm,mix(vec3(1.,.41,.095)*2.1,vec3(1.,.62,.30)*1.25,uCut>-90.?.8:uGlow),max(uSodium,0.));if(uSodium<0.)warm=mix(vec3(.62,.74,1.),vec3(.98,.98,1.0),clamp(l*1.1,0.,1.))*1.05;vec3 e=mt==14?emi:mt==9?alb*2.6:alb*(l*l*1.42+l*.16)*(.92+.12*vnoise(p*.7));if(uIndoor>.5&&mt!=8&&mt!=9)e=alb*(.25+.75*max(N.y,0.)+.22*max(N.z,0.))*max(ao,.25)*1.5;col=e*warm*uDim+alb*ambient(N)*ao*.10;
    if(uHi>-.5){float me=step(abs(vK.z-uHi),.5);col=mix(col*vec3(.15,.17,.21),(col+dot(col,vec3(.34))*.8)*uHiCol*1.35+alb*.06,me);}
    if(back&&uCut>-90.)col=vec3(.055,.060,.064);
  }else{
    float sh=shadowAt(vW+N*.12,.0011);col=shade(vW,N,V,alb,rough,metal,ao,sh)+emi;
    if(back&&uCut>-90.)col=mix(col,vec3(.05,.055,.06),.85);
  }
  #ifdef HULLPAINT
  if(uCut>-90.){float e=smoothstep(.34,.0,vW.z-uCut);col=mix(col,vec3(1.,.50,.16)*1.5,e*(back?.0:.85)*(mt==1?.5:1.));}
  #endif
  #ifdef BUILD
  if(vHeat>.01){float dx=1e3;float bx[14];bx[0]=175.;bx[1]=140.;for(int i=2;i<13;i++)bx[i]=140.-26.*float(i-1);bx[13]=-175.;for(int i=0;i<14;i++)dx=min(dx,abs(vO.x-bx[i]));dx=min(dx,min(abs(vO.y+3.4),min(abs(vO.y-5.6),abs(vO.y-15.7))));float fl=.65+.5*vnoise(vec3(vO.xy*1.6,uTime*7.));col+=vec3(1.,.42,.10)*exp(-dx*3.4)*vHeat*9.*fl+vec3(1.,.8,.55)*exp(-dx*15.)*vHeat*16.*fl;}
  #endif
  col=fogged(col,vW);
  if(uSel.x>-.5){float me=step(uSel.x-.5,vK.z)*step(vK.z,uSel.y+.5);vec3 g=vec3(dot(col,vec3(.3,.55,.15)));col=mix(mix(mix(col,g,.7),uSelBg,.46),col*1.12+vec3(.95,.12,.46)*(.05+.7*pow(1.-max(dot(N,V),0.),2.2)),me);}
  gl_FragColor=vec4(col,1.);}`;
export const STEAM = { value: 0 }, FLOW = { uFlowT: { value: 0 }, uFlowOn: { value: 1 }, uHeat: { value: 1 }, uSelBg: { value: new THREE.Color(.05, .045, .07) } }, PICKABLE = [];
export const tex = { uDeck: { value: null }, uNoise: { value: null } };
export function solid(geo, { build = false, parts = false, hull = false, spin = false, air = false, indoor = false, sodium = 0, dim = 1, own = null, liv = null, folded = false, clear = false, glass = false, crew = false, ground = false, sheer = false, rig = null, expl = null, sel = null, name = '', defs = null } = {}) {
  const defines = {}; if (build) defines.BUILD = ''; if (parts) defines.PARTS = ''; if (hull) defines.HULLPAINT = ''; if (spin) defines.SPIN = ''; if (air) defines.AIRFRAME = ''; if (liv) defines.LIV = ''; if (folded) defines.FOLDED = ''; if (clear) defines.CLEAR = ''; if (glass) defines.GLASS = ''; if (crew) defines.CREW = ''; if (ground) defines.GROUND = ''; if (sheer) defines.SHEER = ''; if (rig) defines.RIG = ''; if (expl) defines.EXPL = ''; Object.assign(defines, defs || {});
  const uniforms = { ...U, ...tex, uMin: { value: new THREE.Vector3(...geo.userData.min) }, uScale: { value: geo.userData.scale }, uIndoor: { value: indoor ? 1 : 0 }, uDim: { value: dim }, uBurn: { value: 0 }, uSodium: { value: sodium }, uSteam: STEAM, ...FLOW, uSel: sel || { value: new THREE.Vector2(-1, -1) }, uHook: { value: 0 }, ...(rig ? { uRig: rig } : {}), ...(expl ? { uExpl: expl } : {}), ...(liv || {}), ...(own || {}) };
  const m = new THREE.ShaderMaterial({ defines, uniforms, vertexShader: COMMON + VERT, fragmentShader: FCOMMON + FRAG, side: THREE.DoubleSide, transparent: glass || ground || sheer, depthWrite: !(glass || ground || sheer) }); if (glass || ground || sheer) return m;
  // identity pass: position and part number under the pointer, compiled only when it is first needed
  m.userData.name = name; m.userData.mkPick = () => { const id = PICKABLE.push(name) - 1; return m.userData.pick = new THREE.ShaderMaterial({ defines: { ...defines, PICK: clear ? 1 : 1 }, uniforms: { ...uniforms, uPickId: { value: id } }, vertexShader: COMMON + VERT, fragmentShader: FCOMMON + FRAG, side: THREE.DoubleSide }); };
  m.userData.depth = new THREE.ShaderMaterial({ defines, uniforms, vertexShader: COMMON + VERT, fragmentShader: FCOMMON + `varying vec3 vW,vN,vC,vO,vK;void main(){${CLIP}if(vK.y>14.5)discard;gl_FragColor=vec4(1.);}`, side: THREE.DoubleSide, colorWrite: false }); return m;
}

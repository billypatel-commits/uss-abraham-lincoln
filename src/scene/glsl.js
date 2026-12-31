// Shared uniforms and GLSL. Every material in the scene lights itself from the same photographic sky.
import { Vector2, Vector3, Vector4, Matrix4, Color, Data3DTexture, RedFormat, UnsignedByteType, LinearFilter, RepeatWrapping } from 'three';
// Value noise lives in a 64-cubed texture: one filtered fetch instead of eight hashes per sample.
function noiseVolume() { const n = 64, d = new Uint8Array(n ** 3); let s = 1862; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s >>> 24; } const t = new Data3DTexture(d, n, n, n); t.format = RedFormat; t.type = UnsignedByteType; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = t.wrapR = RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
const arr = (n, f) => Array.from({ length: n }, f);
export const U = {
  uTime: { value: 0 }, uSkyA: { value: null }, uSkyB: { value: null }, uSkyMix: { value: 0 }, uRotA: { value: 0 }, uRotB: { value: 0 }, uGainA: { value: 1 }, uGainB: { value: 1 },
  uShA: { value: arr(9, () => new Vector3()) }, uShB: { value: arr(9, () => new Vector3()) },
  uSunDir: { value: new Vector3(.5, .5, .3) }, uSunCol: { value: new Color(3, 3, 3) }, uShadow: { value: null }, uShadowMat: { value: new Matrix4() }, uShadowOn: { value: 1 }, uBounce: { value: new Color(0, 0, 0) },
  uNight: { value: 0 }, uGlow: { value: 1 }, uCut: { value: -1e5 }, uHaze: { value: .00006 }, uUnder: { value: 0 }, uUnderCol: { value: new Color(.012, .125, .175) }, uHiCol: { value: new Color(1, 1, 1) }, uVol: { value: noiseVolume() },
  uClipY: { value: -1000 }, uMirror: { value: 0 }, uSpeed: { value: 15 }, uFlow: { value: new Vector2() }, uSea: { value: 1 }, uWakeAmt: { value: 1 }, uFlat: { value: 0 },
  uPart: { value: arr(18, () => new Vector4(0, 0, 0, 0)) }, uBuild: { value: 2 }, uBuildSeed: { value: 0 }, uWaterY: { value: 0 }, uHi: { value: -1 }, uInk: { value: 0 },
  uBays: { value: arr(12, () => new Vector4(0, 0, 0, 0)) },
  uLampPos: { value: arr(8, () => new Vector4(0, -999, 0, 1)) }, uLampCol: { value: arr(8, () => new Color(0, 0, 0)) }
};
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
#define PI 3.14159265
precision highp sampler3D;uniform sampler3D uVol;
uniform float uTime,uSkyMix,uRotA,uRotB,uGainA,uGainB,uNight,uGlow,uCut,uHaze,uUnder,uClipY,uShadowOn,uWaterY,uFlat,uMirror;
uniform sampler2D uSkyA,uSkyB; uniform sampler2D uShadow; uniform mat4 uShadowMat;
uniform vec3 uShA[9]; uniform vec3 uShB[9]; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uUnderCol,uBounce;
uniform vec4 uLampPos[8]; uniform vec3 uLampCol[8];
vec3 rotY(vec3 d,float a){float c=cos(a),s=sin(a);return vec3(c*d.x+s*d.z,d.y,-s*d.x+c*d.z);}
vec3 decodeSky(vec3 e){e=pow(e,vec3(2.2));return e/max(1.-e,vec3(.045));}
vec3 skyOne(sampler2D t,vec3 d,float lod){float u=fract(atan(-d.z,-d.x)/(2.*PI)+1.);float v=1.-acos(clamp(d.y,-1.,1.))/PI*2.;
  vec2 uv=vec2(u,clamp(v,.004+.0018*exp2(lod),1.));vec2 ts=vec2(textureSize(t,0));
  // derivative-free lookup avoids the seam at the wrap
  return decodeSky(textureLod(t,uv,lod).rgb);}
vec3 sky(vec3 d,float lod){d.y=max(d.y,0.);d=normalize(d);vec3 a=uSkyMix<.999?skyOne(uSkyA,rotY(d,uRotA),lod)*uGainA:vec3(0.);vec3 b=uSkyMix>.001?skyOne(uSkyB,rotY(d,uRotB),lod)*uGainB:vec3(0.);return mix(a,b,uSkyMix);}
vec3 shE(vec3 sh[9],vec3 n){return max(vec3(0.),.886227*sh[0]+1.023328*(sh[1]*n.y+sh[2]*n.z+sh[3]*n.x)+.858086*(sh[4]*n.x*n.y+sh[5]*n.y*n.z+sh[7]*n.x*n.z)+.247708*sh[6]*(3.*n.z*n.z-1.)+.429043*sh[8]*(n.x*n.x-n.y*n.y))/PI;}
vec3 ambient(vec3 n){return mix(shE(uShA,rotY(n,uRotA))*uGainA,shE(uShB,rotY(n,uRotB))*uGainB,uSkyMix);}
float hash1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uVol,(i+f+.5)/64.,0.).r;}
#ifdef FRAG
float shadowAt(vec3 wp,float bias){if(uShadowOn<.5)return 1.;vec4 s=uShadowMat*vec4(wp,1.);vec3 q=s.xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
  vec2 px=1./vec2(textureSize(uShadow,0));float a=hash1(gl_FragCoord.xy)*6.283,r=0.;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
  for(int i=0;i<9;i++){float fi=float(i)+.5;float t=fi*2.399963;vec2 o=m*vec2(cos(t),sin(t))*sqrt(fi/9.)*2.1;r+=step(q.z-bias,texture2D(uShadow,q.xy+o*px).r);}return r/9.;}
vec3 lamps(vec3 p,vec3 n){vec3 c=vec3(0.);for(int i=0;i<8;i++){vec3 d=uLampPos[i].xyz-p;float r=uLampPos[i].w,l=length(d);c+=uLampCol[i]*max(0.,dot(n,d/l)*.75+.25)/(1.+l*l/(r*r))*smoothstep(r*7.,r*2.,l);}return c*uNight;}
vec3 fogged(vec3 c,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);v/=d;
  if(uUnder>.001){float f=1.-exp(-d*.0085);vec3 w=uUnderCol*(.35+1.1*smoothstep(-1.,1.,v.y)+.9*pow(max(0.,dot(v,uSunDir)),6.));vec3 tr=exp(-d*vec3(.020,.0055,.004));c=mix(c,mix(c*tr,w,f),uUnder);}
  float h=max(wp.y,0.);float f=(1.-exp(-d*uHaze*exp(-h*.004)))*(1.-uUnder);vec3 hz=sky(normalize(vec3(v.x,.012,v.z)),5.);return mix(c,hz,f);}
float D_GGX(float nh,float a){float a2=a*a;float d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
vec3 shade(vec3 wp,vec3 N,vec3 V,vec3 alb,float rough,float metal,float ao,float sh){
  vec3 L=uSunDir,H=normalize(L+V);float nl=max(dot(N,L),0.),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
  vec3 f0=mix(vec3(.04),alb,metal);float a=rough*rough;vec3 F=f0+(1.-f0)*pow(1.-vh,5.);float k=a*.5+.01;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);
  vec3 dif=alb*(1.-metal);vec3 sun=uSunCol*nl*sh;vec3 c=dif*(sun/PI*1.6+ambient(N)*ao*1.35+lamps(wp,N)*mix(ao,1.,.4))+sun*F*D_GGX(nh,a)*G;
  if(uUnder>.5){vec3 q=vec3(wp.xz*.33+N.xz*wp.y*.2,uTime*.55);float ca=1.-abs(2.*vnoise(q)-1.);ca*=1.-abs(2.*vnoise(q*1.9+7.)-1.);ca=pow(ca,3.)*4.;float wl=max(dot(N,V),0.)*exp(-length(cameraPosition-wp)*.018)*1.5;c=dif*vec3(1.,.80,.56)*wl*1.6+f0*metal*vec3(1.,.78,.5)*(pow(max(dot(N,normalize(V+vec3(0.,.55,0.))),0.),5.)*2.6+wl*.7)+dif*(uUnderCol*(2.6+3.2*N.y)+vec3(.55,.75,.72)*(max(N.y*.6+.4,0.)*(.35+ca)))*mix(ao,1.,.3)*1.15+f0*mix(vec3(0.),vec3(.35,.7,.75)*pow(max(dot(reflect(-V,N),vec3(0.,1.,0.)),0.),2.)*2.2,metal);return c;}
  vec3 R=reflect(-V,N);vec3 Fa=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);vec3 env=R.y>-.02?sky(R,2.+rough*7.):sky(vec3(R.x,-R.y*.6+.05,R.z),4.+rough*5.)*vec3(.22,.3,.34);if(uBounce.r>0.)env=mix(env*.8,uBounce,smoothstep(.28,-.12,R.y)*.9);c+=env*Fa*ao*ao*(1.-rough*.55);if(uBounce.r>0.)c+=dif*uBounce*max(.35-.65*N.y,0.)*.55*ao;return c;}
#endif
`;
export const FCOMMON = '#define FRAG\n' + COMMON;

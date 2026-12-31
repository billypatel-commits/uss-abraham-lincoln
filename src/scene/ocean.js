// Deep-water ocean: JONSWAP spectrum -> GPU FFT (Tessendorf) in three cascades, plus a ship wake solved from the Kelvin integral.
import * as THREE from 'three'; import { COMMON, FCOMMON, U } from './glsl.js'; import { hbAt } from '../../tools/lib/form.mjs';
// half-breadth of the hull over length and depth, so the sea never fills the ship
const HX = 170, HY0 = -12, HY1 = 4, HW = 512, HH = 48;
function hullTexture() { const d = new Uint16Array(HW * HH * 4); for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) { const v = hbAt(-HX + (i + .5) / HW * 2 * HX, HY0 + (j + .5) / HH * (HY1 - HY0)); d[(j * HW + i) * 4] = THREE.DataUtils.toHalfFloat(Number.isFinite(v) && v > .05 ? v : -4); } const t = new THREE.DataTexture(d, HW, HH, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
const HULL = `uniform sampler2D uHull;uniform float uHullOn;float hullAt(float x,float y){if(uHullOn<.5||abs(x)>170.)return -4.;return texture2D(uHull,vec2((x+170.)/340.,(y+12.)/16.)).r;}`;
const VS = `out vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Fullscreen { constructor() { this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); } draw(r, mat, target = null) { this.mesh.material = mat; r.setRenderTarget(target); r.render(this.scene, this.cam); } }
const raw = (fs, uniforms, n = 1) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: `precision highp float;precision highp sampler2D;in vec2 vUv;${Array.from({ length: n }, (_, i) => `layout(location=${i}) out vec4 o${i};`).join('')}\n${fs}`, uniforms, depthTest: false, depthWrite: false });
export class Ocean {
  constructor(renderer, fsq, { N = 256, rings = 340, segs = 420 } = {}) {
    this.r = renderer; this.q = fsq; this.N = N; this.L = [613, 127, 23.7]; const cut = [0, 2 * Math.PI / 127 * 5, 2 * Math.PI / 23.7 * 5, 1e9];
    const ft = (c = 2) => new THREE.WebGLRenderTarget(N, N, { count: c, type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.a = ft(); this.b = ft(); this.c = this.L.map((L, i) => {
      const t = new THREE.DataTexture(this.spectrum(L, cut[i], cut[i + 1], 77 + i), N, N, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true;
      const out = new THREE.WebGLRenderTarget(N, N, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); out.textures.forEach(x => { x.anisotropy = 8; });
      return { L, h0: t, out };
    });
    this.mSpec = raw(`uniform sampler2D h0;uniform float t,L,N;vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}vec2 im(vec2 a){return vec2(-a.y,a.x);}
      void main(){vec2 p=floor(vUv*N);vec2 n=p-N*step(N*.5,p);vec2 k=n*6.2831853/L;float K=max(length(k),1e-5);vec4 h=texelFetch(h0,ivec2(p),0);float w=sqrt(9.81*K);w=floor(w/.0314159)*.0314159;vec2 e=vec2(cos(w*t),sin(w*t));
      vec2 H=cm(h.xy,e)+cm(h.zw,vec2(e.x,-e.y));vec2 iH=im(H);vec2 Dx=-iH*k.x/K,Dz=-iH*k.y/K;vec2 Sx=iH*k.x,Sz=iH*k.y;vec2 xx=H*k.x*k.x/K,zz=H*k.y*k.y/K,xz=H*k.x*k.y/K;
      o0=vec4(Dx+im(Dz),H+im(xz));o1=vec4(Sx+im(Sz),xx+im(zz));}`, { h0: { value: null }, t: { value: 0 }, L: { value: 1 }, N: { value: N } }, 2);
    this.mFft = raw(`uniform sampler2D s0,s1;uniform float sz,N;uniform bool horiz;vec4 tw(vec4 v,vec2 w){return vec4(v.x*w.x-v.y*w.y,v.x*w.y+v.y*w.x,v.z*w.x-v.w*w.y,v.z*w.y+v.w*w.x);}
      void main(){vec2 p=floor(vUv*N);float i=horiz?p.x:p.y;float ev=floor(i/sz)*(sz*.5)+mod(i,sz*.5);ivec2 a=horiz?ivec2(ev,p.y):ivec2(p.x,ev),b=horiz?ivec2(ev+N*.5,p.y):ivec2(p.x,ev+N*.5);float g=6.2831853*(i/sz);vec2 w=vec2(cos(g),sin(g));
      o0=texelFetch(s0,a,0)+tw(texelFetch(s0,b,0),w);o1=texelFetch(s1,a,0)+tw(texelFetch(s1,b,0),w);}`, { s0: { value: null }, s1: { value: null }, sz: { value: 2 }, N: { value: N }, horiz: { value: true } }, 2);
    this.mOut = raw(`uniform sampler2D s0,s1;uniform float N,chop;void main(){ivec2 p=ivec2(vUv*N);vec4 a=texelFetch(s0,p,0),b=texelFetch(s1,p,0);vec3 D=vec3(a.x*chop,a.z,a.y*chop);float jx=1.-b.z*chop,jz=1.-b.w*chop,jc=a.w*chop;float J=jx*jz-jc*jc;o0=vec4(D,1.);o1=vec4(b.x/max(jx,.25),b.y/max(jz,.25),J,b.x*b.x+b.y*b.y);}`, { s0: { value: null }, s1: { value: null }, N: { value: N }, chop: { value: 1.15 } }, 2);
    this.makeNoise(); this.makeWake(); this.makeMesh(rings, segs);
  }
  spectrum(L, k0, k1, seed) {
    const N = this.N, h = new Float32Array(N * N * 2), out = new Float32Array(N * N * 4); let s = seed; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2831853 * rnd());
    const g = 9.81, U10 = 9.5, F = 220e3, wp = 22 * Math.pow(g * g / (U10 * F), 1 / 3), al = .076 * Math.pow(U10 * U10 / (F * g), .22), dk = 2 * Math.PI / L, th0 = 2.55;
    for (let m = 0; m < N; m++) for (let n = 0; n < N; n++) {
      const kx = (n < N / 2 ? n : n - N) * dk, kz = (m < N / 2 ? m : m - N) * dk, k = Math.hypot(kx, kz), i = m * N + n; if (k < 1e-6 || k < k0 || k >= k1) { gauss(); gauss(); continue; }
      const w = Math.sqrt(g * k), sg = w <= wp ? .07 : .09, r = Math.exp(-((w - wp) ** 2) / (2 * sg * sg * wp * wp)), S = al * g * g / w ** 5 * Math.exp(-1.25 * (wp / w) ** 4) * 3.3 ** r;
      const th = Math.atan2(kz, kx) - th0, sp = w < wp ? 5 * (w / wp) ** 3 : 5 * (w / wp) ** -1.5, D = Math.pow(Math.abs(Math.cos(th / 2)), 2 * sp) * (sp * .28 + .38) / Math.PI + .015;
      const P = S * D * g / (2 * w) / k * Math.exp(-((k * .012) ** 2)), A = Math.sqrt(2 * P) * dk / Math.SQRT2 * .5 * Math.SQRT2; h[i * 2] = gauss() * A; h[i * 2 + 1] = gauss() * A;
    }
    for (let m = 0; m < N; m++) for (let n = 0; n < N; n++) { const i = m * N + n, j = ((N - m) % N) * N + (N - n) % N; out.set([h[i * 2], h[i * 2 + 1], h[j * 2], -h[j * 2 + 1]], i * 4); }
    return out;
  }
  makeNoise() { // tileable foam: layered cellular noise
    const t = this.noise = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); t.texture.anisotropy = 8;
    this.q.draw(this.r, raw(`vec2 h2(vec2 p,float P){p=mod(p,P);vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
      vec2 cell(vec2 u,float P){u*=P;vec2 i=floor(u),f=fract(u);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(i+g,P);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}
      float vn(vec2 u,float P){u*=P;vec2 i=floor(u),f=fract(u);f=f*f*(3.-2.*f);return mix(mix(h2(i,P).x,h2(i+vec2(1,0),P).x,f.x),mix(h2(i+vec2(0,1),P).x,h2(i+vec2(1,1),P).x,f.x),f.y);}
      float fb(vec2 u,float P){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(u,P);P*=2.;a*=.5;}return s;}
      void main(){vec2 u=vUv;vec2 w=u+.03*vec2(fb(u,8.),fb(u+.37,8.));float lace=1.-smoothstep(.0,.16,cell(w,14.).y);lace=max(lace*.85,(1.-smoothstep(0.,.2,cell(w+.2,31.).y))*.75);lace=max(lace,(1.-smoothstep(0.,.28,cell(w+.6,73.).y))*.6);float bub=1.-smoothstep(0.,.55,cell(u,110.).x);
      o0=vec4(clamp(lace*.75+bub*.25,0.,1.),fb(u,6.),fb(vec2(u.x,u.y),24.),bub);}`, {}), t);
  }
  makeWake() { // stationary wave pattern of a moving hull: superpose waves whose phase speed matches the ship along each heading
    this.wakeSpeed = 13.4; const t = this.wake = new THREE.WebGLRenderTarget(1536, 768, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
    this.q.draw(this.r, raw(`const float U=13.4;
      float h1(float x){return fract(sin(x*12.9898)*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}
      float fbm(vec2 p){return .5*vn(p)+.25*vn(p*2.1)+.125*vn(p*4.3)+.0625*vn(p*8.7);}
      void main(){float d=mix(-60.,1440.,vUv.x),z=vUv.y*500.;vec3 s=vec3(0.);
      // bow and stern systems; d = metres aft of the stem
      for(int q=0;q<3;q++){float x=d-(q==0?4.:q==1?70.:312.);float amp=q==0?1.:q==1?.38:-.75;float zz=z-(q==0?0.:q==1?17.:10.);if(x<-20.)continue;
        for(int i=0;i<340;i++){float th=(-1.50+float(i)*3.0/339.);float c=cos(th);float k=9.81/(U*U*c*c);if(k>1.6)continue;float hull=exp(-k*2.2)*(1./(c*c*c))*.55;float ph=k*(x*c+zz*sin(th));float A=amp*hull*smoothstep(-20.,30.,x);s+=A*vec3(cos(ph)*k*c,cos(ph)*k*sin(th),sin(ph));}}
      s*=3.0/339.*.95;float env=exp(-max(0.,d-250.)/900.);s*=env;
      // foam: bow sheet peeling off the hull, turbulent stern wake, faint cusp crests
      float X=d;float hullz=20.4*(1.-pow(1.-clamp(X/130.,0.,1.),1.475));float inhull=step(0.,X)*step(X,316.);
      float side=z-hullz;float bow=exp(-pow(max(0.,side-X*.035)/(1.2+X*.045),2.))*smoothstep(-2.,10.,X)*exp(-X/115.)*1.35;
      float peel=exp(-pow((side-(X-14.)*.205)/(1.5+X*.03),2.))*smoothstep(6.,40.,X)*exp(-X/190.)*.95;
      float rub=exp(-max(side,0.)/(1.3+1.6*fbm(vec2(X*.05,1.))))*inhull*(.35+.5*fbm(vec2(X*.09,3.)));
      float a=max(0.,X-312.),w=17.+a*.045+7.*fbm(vec2(a*.012,7.))*smoothstep(0.,200.,a);float e=abs(z-w*.86);float st=step(312.,X)*smoothstep(w*1.12,w*.8,z)*exp(-a/620.);float edge=step(312.,X)*exp(-e*e/(18.+a*.12))*exp(-a/760.);
      float cusp=smoothstep(.55,1.5,s.z)*.0;
      o0=vec4(s,1.);o1=vec4(clamp(max(max(bow,peel),max(rub,max(st*.72,edge*.95)))+cusp,0.,1.2),clamp(st*.95+edge*.4+bow*.55+rub*.2,0.,1.),smoothstep(0.,1.,inhull*exp(-max(side,0.)/9.)),1.);}`, {}, 2), t);
  }
  makeMesh(R, S) {
    const p = [], idx = []; for (let j = 0; j <= R; j++) { const f = j / R, r = 1.2 * Math.pow(26000 / 1.2, Math.pow(f, .92)) - 1.2; for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2 + (j & 1 ? Math.PI / S : 0); p.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    this.uniforms = { ...U, d0: { value: this.c[0].out.textures[0] }, d1: { value: this.c[1].out.textures[0] }, d2: { value: this.c[2].out.textures[0] }, n0: { value: this.c[0].out.textures[1] }, n1: { value: this.c[1].out.textures[1] }, n2: { value: this.c[2].out.textures[1] }, uL: { value: new THREE.Vector3(...this.L) }, uNoise: { value: this.noise.texture }, uWake: { value: this.wake.textures[0] }, uWakeF: { value: this.wake.textures[1] }, uRefl: { value: null }, uReflOn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uCenter: { value: new THREE.Vector2() }, uHull: { value: hullTexture() }, uHullOn: { value: 1 } };
    const shared = `uniform sampler2D d0,d1,d2,n0,n1,n2,uNoise,uWake,uWakeF,uRefl;uniform vec3 uL;uniform vec2 uFlow,uRes,uCenter;uniform float uSea,uWakeAmt,uReflOn,uSpeed;${HULL}
      vec2 wuv(vec2 p){return vec2((151.2-p.x+60.)/1500.,min(abs(p.y),499.)/500.);} float wmask(vec2 p){float d=151.2-p.x;return smoothstep(-58.,-30.,d)*smoothstep(1430.,900.,d)*smoothstep(495.,380.,abs(p.y));}`;
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.DoubleSide,
      vertexShader: COMMON + shared + `varying vec3 vW;varying vec2 vP;varying float vH;void main(){vec2 p=position.xz+uCenter;float r=length(position.xz);vec2 q=p+uFlow;float f0=smoothstep(9000.,2500.,r),f1=smoothstep(1400.,350.,r),f2=smoothstep(170.,40.,r);
        vec3 D=textureLod(d0,q/uL.x,0.).xyz*f0;D+=textureLod(d1,q/uL.y,0.).xyz*f1;D+=textureLod(d2,q/uL.z,0.).xyz*f2;D*=uSea;vec4 wk=textureLod(uWake,wuv(p),0.);vec2 wf=textureLod(uWakeF,wuv(p),0.).yz;float wm=wmask(p)*uWakeAmt;D*=1.-.75*wf.y*uWakeAmt;D.y+=wk.z*wm;D*=1.-uFlat;
        vP=p;vH=D.y;vec3 w=vec3(p.x+D.x,D.y+uWaterY,p.y+D.z);vec2 cd=w.xz-cameraPosition.xz;w.y-=dot(cd,cd)/12742000.;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: FCOMMON + shared + `varying vec3 vW;varying vec2 vP;varying float vH;uniform float uBuild;
        void main(){ if(vW.z<uCut||abs(vW.z)<hullAt(vW.x,0.)-.45)discard; vec2 q=vP+uFlow;vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;
        vec4 a=texture2D(n0,q/uL.x),b=texture2D(n1,q/uL.y),c=texture2D(n2,q/uL.z);float f1=smoothstep(5200.,900.,dist),f2=smoothstep(900.,90.,dist);
        vec4 wf=texture2D(uWakeF,wuv(vP));vec4 wk=texture2D(uWake,wuv(vP));float wm=wmask(vP)*uWakeAmt;float calm=1.-.7*wf.y*uWakeAmt;
        vec2 sl=(a.xy+b.xy*mix(.35,1.,f1)+c.xy*f2)*uSea*calm;sl.x+=-wk.x*wm;sl.y+=wk.y*sign(vP.y)*wm;
        // fine capillary detail close to camera, scrolling noise
        vec2 cq=q*.9;sl+=(vec2(texture2D(uNoise,cq*.11+uTime*.006).b,texture2D(uNoise,cq*.13-uTime*.005+.4).b)-.47)*.16*smoothstep(260.,20.,dist)*uSea;
        sl*=1.-uFlat*.93; vec3 N=normalize(vec3(-sl.x,1.,-sl.y));
        // unresolved wave slope widens the reflection with distance
        float var=(a.w-dot(a.xy,a.xy))*.0+ .0016+.022*uSea*uSea*(1.-f2*.55)*(1.-.35*f1)*(1.-uFlat);float rough=sqrt(var);
        bool below=!gl_FrontFacing; 
        if(cameraPosition.y<vW.y+.001 && uUnder>.5){ // seen from underneath: Snell's window
          vec3 I=-V;vec3 Nd=-N;float ci=dot(-I,Nd);float eta=1.333;float k=1.-eta*eta*(1.-ci*ci);vec3 col=uUnderCol*.9;if(k>0.){vec3 T=normalize(eta*I+(eta*ci-sqrt(k))*Nd);float fr=.02+.98*pow(1.-sqrt(k),5.);col=mix(sky(T,2.)*1.1+uSunCol*.6*pow(max(0.,dot(T,uSunDir)),90.),col,fr);}
          float foam=clamp(wf.x*uWakeAmt*wm,0.,1.)*texture2D(uNoise,q*.021).r;col=mix(col,vec3(.55,.75,.78)*ambient(vec3(0,1,0))*1.5,foam*.7);gl_FragColor=vec4(fogged(col,vW),1.);return;}
        if(dot(N,V)<0.)N=normalize(N-1.05*V*dot(N,V));
        float nv=max(dot(N,V),0.);vec3 R=reflect(-V,N);R.y=abs(R.y)+rough*.35;R=normalize(R);float F=.02+.98*pow(1.-nv,5.);F/=1.+rough*3.2*(1.-nv);
        float sh=shadowAt(vec3(vW.x,.6,vW.z),.0025);
        vec3 refl=sky(R,1.5+rough*16.);
        if(uReflOn>.5&&dist<2600.){vec2 suv=gl_FragCoord.xy/uRes;vec2 o=vec2(sl.x*-V.z+sl.y*V.x,abs(sl.x)+abs(sl.y))*vec2(.32,.42)*mix(1.,.28,smoothstep(40.,900.,dist));vec4 s=vec4(0.);for(int i=-2;i<=2;i++)s+=texture2D(uRefl,clamp(suv+vec2(o.x,-o.y*.35+float(i)*rough*.045),.002,.998));s/=5.;refl=mix(refl,s.rgb/max(s.a,.001),s.a);}
        // sun glitter
        vec3 H=normalize(uSunDir+V);float al=max(.02,rough*1.05);float nh=max(dot(N,H),0.);vec3 spec=uSunCol*D_GGX(nh,al)*(.02+.98*pow(1.-max(dot(V,H),0.),5.))*.25*sh*step(0.,uSunDir.y);spec=min(spec,vec3(28.));
        // water body: deep absorption colour, light scattered through crests, aerated wake
        vec3 E=ambient(vec3(0,1,0));float aer=clamp(wf.y*wm+0.,0.,1.);vec3 deep=vec3(.0035,.0185,.040),aerC=vec3(.060,.215,.235);
        vec3 body=mix(deep,aerC,aer*.75)*(E*1.5+uSunCol*max(uSunDir.y,0.)*sh*.55);float crest=clamp(vH*.45*uSea+.35,0.,1.6);body+=vec3(.006,.050,.056)*uSunCol*sh*pow(max(0.,dot(V,-normalize(vec3(uSunDir.x,-.18,uSunDir.z)))),3.)*crest*.55;body+=vec3(.004,.024,.034)*E*crest*.6;
        body+=lamps(vec3(vW.x,.5,vW.z),vec3(0,1,0))*vec3(.05,.045,.04);
        vec3 col=mix(body,refl,F)+spec;
        // foam: wave breaking (Jacobian) and hull-generated
        vec2 fu=q*.019;float nA=texture2D(uNoise,fu+sl*.02).r,nB=texture2D(uNoise,fu*3.7+.3).r,big=texture2D(uNoise,q*.0021).g;
        float J=min(a.z,1.)+(b.z-1.)*f1*.8+(c.z-1.)*f2*.35;float wc=smoothstep(.52,.12,J+.0)*uSea*smoothstep(.35,.62,big);
        float fm=wf.x*wm;float foam=wc*(.35+nA*.9)+fm*smoothstep(1.02-fm*1.05,1.25-fm*.5,nA*.75+nB*.45+big*.25);foam=clamp(foam,0.,1.)*(1.-uFlat);
        vec3 fc=vec3(.86,.9,.92)*(E*1.25+uSunCol*(max(uSunDir.y,0.)*.42+.05)*sh+lamps(vW,vec3(0,1,0))*.8);col=mix(col,fc,foam*.92);
        gl_FragColor=vec4(fogged(col,vW),1.);}` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    // the face of the sea where the cutaway slices it: lit from above, darkening with depth
    const sg = new THREE.PlaneGeometry(9000, 2400, 1, 1); sg.translate(0, -1194, 0);
    this.section = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: this.uniforms, side: THREE.DoubleSide, vertexShader: COMMON + `varying vec3 vW;void main(){vW=vec3(position.x,position.y+uWaterY,uCut);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: FCOMMON + shared + `varying vec3 vW;void main(){vec2 q=vec2(vW.x,uCut)+uFlow;float r=length(vW-cameraPosition);float h=(textureLod(d0,q/uL.x,0.).y+textureLod(d1,q/uL.y,0.).y*smoothstep(1400.,350.,r)+textureLod(d2,q/uL.z,0.).y*smoothstep(170.,40.,r))*uSea*(1.-.75*texture2D(uWakeF,wuv(vec2(vW.x,uCut))).z*uWakeAmt);float dy=vW.y-h;if(dy>.02)discard;if(abs(uCut)<hullAt(vW.x,max(vW.y,-11.9))&&vW.y>-11.4)discard;
        float z=-dy;vec3 E=ambient(vec3(0,1,0))+uSunCol*.18;vec3 lit=E*(vec3(.10,.34,.40)*exp(-z*vec3(.30,.085,.060))*.85+vec3(.012,.055,.075)*exp(-z*.022));
        float ray=vnoise(vec3((vW.x+uFlow.x*.0+vW.y*.35)*.09,uTime*.10,1.))*vnoise(vec3((vW.x+vW.y*.35)*.31,uTime*.16,7.));lit*=.72+1.1*ray*exp(-z*.03);
        lit+=E*vec3(.55,.8,.85)*exp(-z*z*9.)*.8;float g=min(1.,abs(mod(-dy,3.048)-.02)/max(fwidth(vW.y)*1.2,1e-4));
        gl_FragColor=vec4(lit+vec3(.0025,.004,.006),1.);}` })); this.section.frustumCulled = false; this.section.renderOrder = 4; this.section.visible = false;
  }
  update(time, cam) {
    const r = this.r, N = this.N; this.uniforms.uCenter.value.set(cam.position.x, cam.position.z);
    for (const c of this.c) {
      const s = this.mSpec.uniforms; s.h0.value = c.h0; s.t.value = time; s.L.value = c.L; this.q.draw(r, this.mSpec, this.a); let A = this.a, B = this.b;
      for (const hz of [true, false]) for (let sz = 2; sz <= N; sz *= 2) { const u = this.mFft.uniforms; u.s0.value = A.textures[0]; u.s1.value = A.textures[1]; u.sz.value = sz; u.horiz.value = hz; this.q.draw(r, this.mFft, B); [A, B] = [B, A]; }
      this.mOut.uniforms.s0.value = A.textures[0]; this.mOut.uniforms.s1.value = A.textures[1]; this.q.draw(r, this.mOut, c.out);
    }
    r.setRenderTarget(null);
  }
}

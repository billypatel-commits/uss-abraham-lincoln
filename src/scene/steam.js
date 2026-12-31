// Soft lit particles for catapult steam, jet exhaust and welding smoke.
import * as THREE from 'three'; import { COMMON, FCOMMON, U } from './glsl.js'; import { tex } from './solid.js';
export class Steam {
  constructor(n = 700) {
    this.n = n; this.p = Array.from({ length: n }, () => ({ life: 0 })); this.i = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...tex }, transparent: true, depthWrite: false, vertexShader: COMMON + `attribute vec4 iA,iB;varying vec2 vU;varying vec4 vB;varying vec3 vW;void main(){float c=cos(iB.y),s=sin(iB.y);vec2 q=mat2(c,s,-s,c)*position.xy*iA.w;vec4 v=viewMatrix*vec4(iA.xyz,1.);v.xy+=q;vW=iA.xyz;vU=position.xy;vB=iB;gl_Position=projectionMatrix*v;}`,
      fragmentShader: FCOMMON + `uniform sampler2D uNoise;varying vec2 vU;varying vec4 vB;varying vec3 vW;void main(){float r=length(vU);if(r>1.)discard;float n=texture2D(uNoise,vU*.16+vB.zz*7.).g,n2=texture2D(uNoise,vU*.42+vB.zz*3.).b;float a=smoothstep(1.,.15,r+.55*(n-.5)+.3*(n2-.5))*vB.x;vec3 c=vec3(.86,.88,.9)*(ambient(vec3(0.,1.,0.))*1.15+uSunCol*(.16+.12*vU.y)*shadowAt(vW,.002)+lamps(vW,vec3(0.,1.,0.))*1.2);c=mix(c,vec3(1.,.42,.12)*3.,vB.w);gl_FragColor=vec4(fogged(c,vW),a);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
  }
  emit(x, y, z, vx, vy, vz, size, grow, life, alpha, hot = 0) { const p = this.p[this.i = (this.i + 1) % this.n]; Object.assign(p, { x, y, z, vx, vy, vz, size, grow, life, max: life, alpha, hot, rot: Math.random() * 6.28, spin: (Math.random() - .5) * .6, seed: Math.random() }); }
  update(dt, cam, wind = -9) {
    const L = []; for (const p of this.p) if (p.life > 0) { p.life -= dt; if (p.life <= 0) continue; const k = Math.exp(-dt * 1.7); p.vx = wind + (p.vx - wind) * k; p.vy = .5 + (p.vy - .5) * k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt; p.rot += p.spin * dt; p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; L.push(p); }
    L.sort((a, b) => b.d - a.d); const A = this.a.array, B = this.b.array; L.forEach((p, i) => { const f = p.life / p.max, al = p.alpha * Math.min(1, (1 - f) * 8) * Math.pow(f, 1.3); A.set([p.x, p.y, p.z, p.size], i * 4); B.set([al, p.rot, p.seed, p.hot * f], i * 4); }); this.mesh.geometry.instanceCount = L.length; this.mesh.visible = L.length > 0; this.a.needsUpdate = this.b.needsUpdate = true;
  }
}

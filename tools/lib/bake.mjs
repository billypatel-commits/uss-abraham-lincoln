// Bakes ambient occlusion (and, for rooms, lamp light) into vertices, in parallel, then packs meshes with meshopt.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { BufferGeometry, BufferAttribute, Ray, Vector3, DoubleSide } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { MeshoptEncoder } from 'meshoptimizer';

if (!isMainThread) {
  const { pos, nor, mat, occ, occIdx, from, to, rays, maxD, lamps, lampMat, reach = 14 } = workerData, CX = reach * 6 / 7, CY = CX / 3;
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(occ, 3)); g.setIndex(new BufferAttribute(occIdx, 1));
  const bvh = new MeshBVH(g, { maxLeafSize: 6 }), out = new Uint8Array(to - from), ray = new Ray(), n = new Vector3(), t = new Vector3(), b = new Vector3(), o = new Vector3();
  const dirs = Array.from({ length: rays }, (_, i) => { const u = (i + .5) / rays, a = i * 2.399963, r = Math.sqrt(u); return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - u)]; });
  let grid = null; if (lamps && lamps.length) { grid = new Map(); for (let i = 0; i < lamps.length; i += 4) { const k = Math.floor(lamps[i] / CX) + ',' + Math.floor(lamps[i + 1] / CY) + ',' + Math.floor(lamps[i + 2] / CX); (grid.get(k) || grid.set(k, []).get(k)).push(i); } }
  for (let i = from; i < to; i++) {
    n.fromArray(nor, i * 3); o.fromArray(pos, i * 3).addScaledVector(n, .035); t.set(Math.abs(n.y) < .9 ? 0 : 1, Math.abs(n.y) < .9 ? 1 : 0, 0).cross(n).normalize(); b.crossVectors(n, t);
    ray.origin.copy(o); const rot = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 6.283, cr = Math.cos(rot), sr = Math.sin(rot); let vis = 0;
    for (const d of dirs) { const dx = d[0] * cr - d[1] * sr, dy = d[0] * sr + d[1] * cr; ray.direction.set(0, 0, 0).addScaledVector(t, dx).addScaledVector(b, dy).addScaledVector(n, d[2]); const h = bvh.raycastFirst(ray, DoubleSide, .001, maxD); if (!h) vis += 1; else vis += Math.pow(h.distance / maxD, 1.4) * .85; }
    let v = vis / rays;
    if (grid && lampMat[mat[i]]) { // direct light from ceiling fixtures
      let e = 0; const cx = Math.floor(o.x / CX), cy = Math.floor(o.y / CY), cz = Math.floor(o.z / CX);
      for (let a = -1; a <= 1; a++) for (let q = 0; q <= 3; q++) for (let c = -1; c <= 1; c++) for (const k of grid.get((cx + a) + ',' + (cy + q) + ',' + (cz + c)) || []) { const lx = lamps[k] - o.x, ly = lamps[k + 1] - o.y, lz = lamps[k + 2] - o.z, d = Math.hypot(lx, ly, lz); if (d > reach || d < 1e-3) continue; const nl = (lx * n.x + ly * n.y + lz * n.z) / d; if (nl <= 0) continue; ray.direction.set(lx / d, ly / d, lz / d); if (!bvh.raycastFirst(ray, DoubleSide, .001, d - .12)) e += nl * lamps[k + 3] / (1 + d * d * .22); }
      v = Math.min(1, .16 + v * .3 + e * .62);
    }
    out[i - from] = Math.round(Math.min(1, v) * 255);
  }
  parentPort.postMessage(out, [out.buffer]);
}

export async function bake(m, { occluders = [m], rays = 40, maxD = 30, lamps = null, lampMat = {}, reach = 14 } = {}) { if (process.env.DRAFT) rays = Math.min(rays, 6);
  const pos = Float32Array.from(m.p), nor = Float32Array.from(m.n), N = m.count, P = [], I = []; let base = 0;
  for (const o of occluders) { for (const v of o.p) P.push(v); for (const v of o.i) I.push(v + base); base += o.count; }
  const occ = Float32Array.from(P), occIdx = Uint32Array.from(I), W = Math.max(2, os.cpus().length - 1), size = Math.ceil(N / W), jobs = []; for (let i = 0; i < N; i += size) jobs.push([i, Math.min(N, i + size)]);
  const ao = new Uint8Array(N), mat = Uint8Array.from(m.m), L = lamps ? Float32Array.from(lamps) : null;
  await Promise.all(Array.from({ length: W }, async () => { let j; while ((j = jobs.shift())) await new Promise((res, rej) => { const [from, to] = j, w = new Worker(fileURLToPath(import.meta.url), { workerData: { pos, nor, mat, occ, occIdx, from, to, rays, maxD, lamps: L, lampMat, reach } }); w.on('message', d => { ao.set(d, from); w.terminate(); res(); }); w.on('error', rej); }); }));
  m.ao = ao; return m;
}

// Layout per vertex (16 bytes): pos u16x3 | ao u8 | mat u8 || normal i8x3 | block u8 || colour u8x3 | part u8
export async function pack(m, file, { block = () => 0 } = {}) {
  await MeshoptEncoder.ready; const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.p.length; i++) { const k = i % 3; if (m.p[i] < mn[k]) mn[k] = m.p[i]; if (m.p[i] > mx[k]) mx[k] = m.p[i]; }
  const ext = mx.map((v, i) => Math.max(v - mn[i], 1e-3)), scale = Math.max(...ext) / 65535;
  // split by construction block, dedupe identical vertices
  const bytes = [], map = new Map(), idx = new Uint32Array(m.i.length); let count = 0; const rec = new Uint8Array(16), dv = new DataView(rec.buffer);
  for (let t = 0; t < m.i.length; t += 3) {
    const v = [m.i[t], m.i[t + 1], m.i[t + 2]], c = [0, 1, 2].map(k => (m.p[v[0] * 3 + k] + m.p[v[1] * 3 + k] + m.p[v[2] * 3 + k]) / 3), blk = block(c, m.t[v[0]], m.m[v[0]]);
    for (let q = 0; q < 3; q++) { const i = v[q]; for (let k = 0; k < 3; k++) dv.setUint16(k * 2, Math.round((m.p[i * 3 + k] - mn[k]) / scale), true); rec[6] = m.ao ? m.ao[i] : 255; rec[7] = m.m[i]; for (let k = 0; k < 3; k++) { dv.setInt8(8 + k, Math.round(m.n[i * 3 + k] * 127)); rec[12 + k] = Math.round(Math.min(1, m.c[i * 3 + k]) * 255); } rec[11] = blk; rec[15] = m.t[i];
      const key = String.fromCharCode(...rec); let id = map.get(key); if (id === undefined) { id = count++; map.set(key, id); bytes.push(...rec); } idx[t + q] = id; }
  }
  let vb = Uint8Array.from(bytes); const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true), nv = new Uint8Array(unique * 16); for (let i = 0; i < count; i++) if (remap[i] !== 0xffffffff) nv.set(vb.subarray(i * 16, i * 16 + 16), remap[i] * 16);
  const ev = MeshoptEncoder.encodeVertexBuffer(nv, unique, 16), ei = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, 4);
  const head = Buffer.from(JSON.stringify({ v: unique, i: idx.length, vb: ev.length, ib: ei.length, min: mn, scale, max: mx })), hl = Buffer.alloc(4); hl.writeUInt32LE(head.length); fs.writeFileSync(file, Buffer.concat([hl, head, Buffer.from(ev), Buffer.from(ei)]));
  console.log(file.split('/').pop(), unique, 'verts', idx.length / 3, 'tris', Math.round((ev.length + ei.length) / 1024), 'KB');
}

// Small procedural-geometry kernel. Everything on the ship is made from these primitives.
// Coordinates: metres, +x toward the bow, +y up, +z to starboard, waterline at y = 0.
export const FT = 0.3048;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export function table(pts) { // piecewise-linear lookup
  return v => {
    if (v <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return b === a ? q : p + (q - p) * (v - a) / (b - a); }
    return pts[pts.length - 1][1];
  };
}
export function curve(pts) { // monotone cubic lookup
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return v => {
    if (v <= pts[0][0]) return pts[0][1]; if (v >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (v > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (v - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return pts[i][1] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + pts[i + 1][1] * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2);
  };
}
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.t = []; this.i = []; this.col = [.5, .5, .5]; this.mat = 0; this.part = 0; this.xf = [[1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]]; }
  // name everything built between open(id) and close(), unless something inside already named itself
  open(id) { (this.ids ||= []).push([id, this.count]); return this; }
  close() { const [id, a] = this.ids.pop(); for (let i = a; i < this.t.length; i++) if (!this.t[i]) this.t[i] = id; return this; }
  get count() { return this.p.length / 3; }
  style(col, mat = this.mat, part = this.part) { this.col = typeof col === 'number' ? hex(col) : col; this.mat = mat; this.part = part; return this; }
  // transform stack: rotation (3x3 row-major) + translation
  at(x, y, z, fn, ry = 0, rz = 0, rx = 0, s = 1, mirror = false) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), cx = Math.cos(rx), sx = Math.sin(rx);
    const Ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], Rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1], Rx = [1, 0, 0, 0, cx, -sx, 0, sx, cx];
    const mm = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; };
    let R = mm(mm(Ry, Rz), Rx).map(v => v * s); if (mirror) for (const k of [2, 5, 8]) R[k] = -R[k];
    const P = this.xf[this.xf.length - 1], Q = mm(P, R);
    const T = [P[0] * x + P[1] * y + P[2] * z + P[9], P[3] * x + P[4] * y + P[5] * z + P[10], P[6] * x + P[7] * y + P[8] * z + P[11]];
    const M = [...Q, ...T]; M.flip = (P.flip || false) !== mirror; this.xf.push(M); fn(this); this.xf.pop(); return this;
  }
  mirrorZ(fn) { fn(this, 1); this.at(0, 0, 0, () => fn(this, -1), 0, 0, 0, 1, true); return this; }
  vert(p, n) {
    const M = this.xf[this.xf.length - 1];
    this.p.push(M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[9], M[3] * p[0] + M[4] * p[1] + M[5] * p[2] + M[10], M[6] * p[0] + M[7] * p[1] + M[8] * p[2] + M[11]);
    const q = norm([M[0] * n[0] + M[1] * n[1] + M[2] * n[2], M[3] * n[0] + M[4] * n[1] + M[5] * n[2], M[6] * n[0] + M[7] * n[1] + M[8] * n[2]]);
    this.n.push(...q); this.c.push(...this.col); this.m.push(this.mat); this.t.push(this.part); return this.count - 1;
  }
  idx(a, b, c) { if (this.xf[this.xf.length - 1].flip) this.i.push(a, c, b); else this.i.push(a, b, c); }
  tri(a, b, c) { const n = norm(cross(sub(b, a), sub(c, a))); this.idx(this.vert(a, n), this.vert(b, n), this.vert(c, n)); return this; }
  // flat quad a-b-c-d (counter-clockwise seen from outside), optionally subdivided for baked light
  quad(a, b, c, d, step = 0) {
    let n = cross(sub(c, a), sub(d, b)); if (len(n) < 1e-9) return this; n = norm(n);
    const nu = step ? Math.max(1, Math.ceil(Math.max(len(sub(b, a)), len(sub(c, d))) / step)) : 1, nv = step ? Math.max(1, Math.ceil(Math.max(len(sub(d, a)), len(sub(c, b))) / step)) : 1;
    const base = this.count; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.vert(mix3(mix3(a, b, i / nu), mix3(d, c, i / nu), j / nv), n);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i; this.idx(k, k + 1, k + nu + 2); this.idx(k, k + nu + 2, k + nu + 1); }
    return this;
  }
  // smooth grid: rows of points; skip(j,i) drops cells
  grid(rows, { flip = false, skip = null, closed = false, flat = false } = {}) {
    const R = rows.length, C = rows[0].length;
    if (flat) { for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) { if (skip && skip(j, i)) continue; const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i]; flip ? this.quad(a, d, c, b) : this.quad(a, b, c, d); } return this; }
    const N = rows.map(r => r.map(() => [0, 0, 0]));
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) {
      let n = cross(sub(rows[j + 1][i + 1], rows[j][i]), sub(rows[j + 1][i], rows[j][i + 1])); if (flip) n = mul(n, -1);
      for (const [a, b] of [[j, i], [j, i + 1], [j + 1, i], [j + 1, i + 1]]) N[a][b] = add(N[a][b], n);
    }
    if (closed) for (let j = 0; j < R; j++) { const s = add(N[j][0], N[j][C - 1]); N[j][0] = s; N[j][C - 1] = s; }
    const id = rows.map((r, j) => r.map((p, i) => this.vert(p, N[j][i])));
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) {
      if (skip && skip(j, i)) continue; const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], d = id[j + 1][i];
      if (flip) { this.idx(a, d, c); this.idx(a, c, b); } else { this.idx(a, b, c); this.idx(a, c, d); }
    }
    return this;
  }
  // axis-aligned box from min to max corner. faces: string of any of 'xXyYzZ' to omit
  box(x0, y0, z0, x1, y1, z1, { step = 0, omit = '' } = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
    const q = (a, b, c, d) => this.quad(a, b, c, d, step);
    if (!omit.includes('Z')) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    if (!omit.includes('z')) q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    if (!omit.includes('X')) q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    if (!omit.includes('x')) q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (!omit.includes('Y')) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (!omit.includes('y')) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    return this;
  }
  cbox(x, y, z, sx, sy, sz, o) { return this.box(x - sx / 2, y - sy / 2, z - sz / 2, x + sx / 2, y + sy / 2, z + sz / 2, o); }
  // extrude an (x,z) polygon (counter-clockwise seen from above) between y0 and y1, with optional outward grow per end
  prism(poly, y0, y1, { step = 0, top = true, bottom = true, grow = 0 } = {}) {
    const n = poly.length, cx = poly.reduce((s, p) => s + p[0], 0) / n, cz = poly.reduce((s, p) => s + p[1], 0) / n;
    const up = poly.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / l * grow, z + (z - cz) / l * grow]; });
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], A = up[i], B = up[(i + 1) % n]; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], step); }
    for (let i = 1; i < n - 1; i++) { if (top) this.tri([up[0][0], y1, up[0][1]], [up[i][0], y1, up[i][1]], [up[i + 1][0], y1, up[i + 1][1]]); if (bottom) this.tri([poly[0][0], y0, poly[0][1]], [poly[i + 1][0], y0, poly[i + 1][1]], [poly[i][0], y0, poly[i][1]]); }
    return this;
  }
  // cylinder / cone between two points
  cyl(a, b, r0, r1 = r0, seg = 10, caps = true, rings = 1) {
    const d = norm(sub(b, a)), u = norm(Math.abs(d[1]) < .9 ? cross(d, [0, 1, 0]) : cross(d, [1, 0, 0])), v = cross(d, u), rows = [];
    for (let j = 0; j <= rings; j++) { const c = mix3(a, b, j / rings), r = lerp(r0, r1, j / rings), row = []; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2; row.push(add(c, add(mul(u, Math.cos(t) * r), mul(v, Math.sin(t) * r)))); } rows.push(row); }
    this.grid(rows, { closed: true, flip: false });
    if (caps) for (const [c, r, s] of [[a, r0, -1], [b, r1, 1]]) if (r > 1e-3) { const n = mul(d, s), k = this.vert(c, n), ids = []; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2; ids.push(this.vert(add(c, add(mul(u, Math.cos(t) * r), mul(v, Math.sin(t) * r))), n)); } for (let i = 0; i < seg; i++) s > 0 ? this.idx(k, ids[i], ids[i + 1]) : this.idx(k, ids[i + 1], ids[i]); }
    return this;
  }
  sphere(x, y, z, r, seg = 16, ry = r, y0 = -1) { // y0: cut-off (-1 full .. 0 hemisphere)
    const rows = [], N = Math.ceil(seg / 2), t0 = Math.asin(y0); for (let j = 0; j <= N; j++) { const f = lerp(t0, Math.PI / 2, j / N), row = []; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2; row.push([x + Math.cos(f) * Math.cos(t) * r, y + Math.sin(f) * ry, z - Math.cos(f) * Math.sin(t) * r]); } rows.push(row); }
    return this.grid(rows, { closed: true });
  }
  tube(pts, r, seg = 6) { for (let i = 0; i < pts.length - 1; i++) this.cyl(pts[i], pts[i + 1], r, r, seg, i === 0 || i === pts.length - 2); return this; }
  sweep(pts, r, seg = 12) { // one continuous pipe through the points
    const n = pts.length, sb = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], fine = [pts[0]]; for (let i = 1; i < n; i++) { const k = Math.max(1, Math.round(Math.hypot(...sb(pts[i], pts[i - 1])) / 1.6)); for (let j = 1; j <= k; j++) fine.push(pts[i - 1].map((v, q) => v + (pts[i][q] - v) * j / k)); }
    let u = null; const rows = fine.map((p, i) => { const d = nm(sb(fine[Math.min(i + 1, fine.length - 1)], fine[Math.max(0, i - 1)])); if (u) { const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = nm(u.map((v, q) => v - d[q] * k)); } else u = nm(cr(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])); const v = cr(d, u); return Array.from({ length: seg + 1 }, (_, j) => { const t = j / seg * Math.PI * 2; return p.map((c, q) => c + (u[q] * Math.cos(t) + v[q] * Math.sin(t)) * r); }); }); this.grid(rows, { closed: true }); return this;
  }
  bar(a, b, w = .08) { // cheap square bar for railings, lattice and antennas
    const d = norm(sub(b, a)), u = mul(norm(Math.abs(d[1]) < .9 ? cross(d, [0, 1, 0]) : cross(d, [1, 0, 0])), w / 2), v = mul(norm(cross(d, u)), w / 2);
    const c = [add(u, v), sub(v, u), mul(add(u, v), -1), sub(u, v)]; for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; this.quad(add(a, p), add(a, q), add(b, q), add(b, p)); } return this;
  }
  rail(pts, h = 1.07, post = 2.4, w = .05) { // stanchions with three wires
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = len(sub(b, a)), n = Math.max(1, Math.round(L / post)); for (let k = 0; k <= n; k++) { const p = mix3(a, b, k / n); this.bar(p, [p[0], p[1] + h, p[2]], w); } for (const f of [.5, 1]) this.bar([a[0], a[1] + h * f, a[2]], [b[0], b[1] + h * f, b[2]], w * .7); }
    return this;
  }
  truss(a, b, w, n, r = .09, taper = 1) { // square lattice tower
    const d = norm(sub(b, a)), u = norm(Math.abs(d[1]) < .9 ? cross(d, [0, 1, 0]) : [1, 0, 0]), v = cross(d, u);
    const c = (t, k) => { const s = lerp(w, w * taper, t) / 2, S = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k & 3]; return add(mix3(a, b, t), add(mul(u, S[0] * s), mul(v, S[1] * s))); };
    for (let k = 0; k < 4; k++) { this.bar(c(0, k), c(1, k), r * 1.5); for (let j = 0; j < n; j++) { this.bar(c(j / n, k), c((j + 1) / n, k + (j & 1 ? 1 : 0)), r); this.bar(c((j + 1) / n, k), c((j + 1) / n, k + 1), r); if (!(j & 1)) this.bar(c(j / n, k + 1), c((j + 1) / n, k), r); } }
    return this;
  }
}

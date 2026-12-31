import { Mesh, FT, lerp, clamp, smooth, rng, mix3, add, hex } from './mesh.mjs';
import { X, S, Y, stbd, port, ELEV, CATS, WIRES, LA, W, T, hb, warp, hbAt, rake, SPONSON, BX, STEM, TRANSOM, STBD_PTS, PORT_PTS, BAYS } from './form.mjs';

export const M = { paint: 0, deck: 1, glass: 2, lamp: 3, metal: 4, black: 5, hull: 6, white: 7, room: 8, glow: 9, bronze: 10 };
export const P = { elev: 1, jbd: 5, sps49: 9, sps48: 10, nav: 11, prop: 12, rudder: 16 };
const HAZE = 0x8d9699, HAZE_D = 0x7b8487, DARK = 0x4a5053, BLACK = 0x15181a, RAFT = 0xb9c0c0, WHITE = 0xe6e9e8, STEEL = 0x6f7678;
const D = Y.deck, N = (m, id, f) => (...a) => { m.open(id); f(...a); m.close(); };
const rect = (x0, x1, z0, z1, cf = 0, ca = 0) => { // plan polygon, optional chamfers at forward / aft corners
  const p = []; if (ca) p.push([x0, z1 - ca], [x0 + ca, z1]); else p.push([x0, z1]);
  if (cf) p.push([x1 - cf, z1], [x1, z1 - cf], [x1, z0 + cf], [x1 - cf, z0]); else p.push([x1, z1], [x1, z0]);
  if (ca) p.push([x0 + ca, z0], [x0, z0 + ca]); else p.push([x0, z0]); return p;
};
const between = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };
const uniq = a => [...new Set(a.map(v => +v.toFixed(3)))].sort((p, q) => p - q);
import { OPEN } from './exterior-dims.mjs'; export { OPEN };

export const LAMPS = [];
function hull(m) {
  const q = [1, .998, .99, .975, .95, .92, .86, .78, .65, .5, .301, .15], ys = [0, .9, 1.9, 2.9, 4.2, 5.6, 7.2, 8.9, 10.4, 12, 13.5, 14.9, 15.7, 16.7, 17.7];
  const xs = uniq([...between(TRANSOM, 82, 3.1), ...between(82, STEM - 1, 2.2), ...[STEM, STEM - .35, STEM - .15, STEM - 2, STEM - 3.2], ...OPEN.flatMap(o => [X(o.a), X(o.b)]), ...BX.filter(b => b < STEM && b > TRANSOM)]);
  m.style(HAZE, M.hull);
  for (const side of [1, -1]) {
    const pt = (x, y) => [warp(x, y), y, side * (x >= STEM ? 0 : hb(x, y))];
    const rows = [...q.map(f => xs.map(x => { const y = -T(x) * f; return [warp(x, y), y, side * (f === 1 || x >= STEM ? 0 : hb(x, y))]; })), ...ys.map(y => xs.map(x => pt(x, y)))];
    const open = OPEN.filter(o => o.side === side);
    m.grid(rows, { flip: side < 0, skip: (j, i) => { const k = j - q.length; if (k < 0) return false; const y = (ys[k] + ys[k + 1]) / 2, x = (xs[i] + xs[i + 1]) / 2; return open.some(o => x < X(o.a) && x > X(o.b) && y > o.y0 && y < o.y1); } });
    for (const o of open) { // rounded corners, jambs and elevator guide rails
      const xa = X(o.a), xb = X(o.b), z = side * hb((xa + xb) / 2, 11), r = 2.6, zi = z - side * .7;
      for (const [cx, sx] of [[xa, -1], [xb, 1]]) for (const [cy, sy] of [[o.y0, 1], [o.y1, -1]]) for (let k = 0; k < 6; k++) {
        const t0 = k / 6 * Math.PI / 2, t1 = (k + 1) / 6 * Math.PI / 2, p = t => [cx + sx * r * (1 - Math.cos(t)), cy + sy * r * (1 - Math.sin(t)), z];
        const a = p(t0), b = p(t1), c = [cx, cy, z]; (sx * sy * side > 0) ? m.tri(c, b, a) : m.tri(c, a, b);
        const f = [[a[0], a[1], zi], [b[0], b[1], zi]]; (sx * sy * side > 0) ? m.quad(a, b, f[1], f[0]) : m.quad(b, a, f[0], f[1]);
      }
      m.style(HAZE_D, M.paint);
      m.box(xb + r, o.y0 - .12, z, xa - r, o.y0, zi, { step: 3 }); m.box(xb + r, o.y1, z, xa - r, o.y1 + .1, zi, { step: 3 });
      for (const cx of [xa + .9, xb - .9]) { m.style(DARK).box(cx - .55, 2.7, z, cx + .55, 17.6, z + side * .75, { step: 2.5 }); m.style(0x2c3133).box(cx - .16, 2.8, z + side * .75, cx + .16, 17.6, z + side * 1.0, { step: 3 }); }
      m.style(HAZE, M.paint).box(xb - 1, 5.1, z, xa + 1, 5.45, z + side * .55, { step: 2.5 }); m.style(HAZE, M.hull);
    }
  }
  // transom, with the open fantail
  const cols = 14; for (let k = 0; k < ys.length - 1; k++) for (let i = 0; i < cols; i++) {
    const y0 = ys[k], y1 = ys[k + 1], z = (y, t) => lerp(-hb(TRANSOM, y), hb(TRANSOM, y), t); if (y0 >= 8.8 && y1 <= 14.95 && i > 1 && i < cols - 2) continue;
    m.quad([TRANSOM, y0, z(y0, i / cols)], [TRANSOM, y0, z(y0, (i + 1) / cols)], [TRANSOM, y1, z(y1, (i + 1) / cols)], [TRANSOM, y1, z(y1, i / cols)]);
  }
  for (let i = 0; i < cols; i++) { const y0 = -T(TRANSOM), z = (y, t) => lerp(-hb(TRANSOM, y * .9), hb(TRANSOM, y * .9), t); m.quad([TRANSOM, y0, z(y0, i / cols)], [TRANSOM, y0, z(y0, (i + 1) / cols)], [TRANSOM, 0, z(0, (i + 1) / cols)], [TRANSOM, 0, z(0, i / cols)]); }
  // sponsons
  for (const [name, side, edge] of [['stbd', 1, stbd], ['port', -1, port]]) for (const sp of SPONSON[name]) {
    const ss = uniq([...between(sp.s0, sp.s1, 10), sp.s0 + 3, sp.s1 - 3, sp.s0 + 7, sp.s1 - 7, ...BX.map(S).filter(s => s > sp.s0 && s < sp.s1), ...(side > 0 ? STBD_PTS : PORT_PTS).map(p => p[0]).filter(s => s > sp.s0 && s < sp.s1)]);
    const ring = s => { const x = X(s), e = Math.min(smooth(sp.s0 - .5, sp.s0 + 8, s), smooth(sp.s1 + .5, sp.s1 - 8, s)), long = sp.s1 - sp.s0 > 30, k = long ? lerp(.55, 1, e) : 1, yk = Math.min(sp.yk(s) + (1 - e) * (long ? 1.6 : 0), 17), zh = hbAt(x, yk), zo = Math.max(zh, lerp(zh, edge(s) - .5, k)), ym = Math.min(yk + (zo - zh) * .62, 16.2), zt = Math.max(hbAt(x, 17.7), zo);
      return [[x, yk, zh * .985], [x, lerp(yk, ym, .33), lerp(zh, zo, .42)], [x, lerp(yk, ym, .68), lerp(zh, zo, .76)], [x, ym, zo], [x, lerp(ym, 17.7, .5), lerp(zo, zt, .5)], [x, 17.7, zt], [x, 17.7, hbAt(x, 17.7) * .96]].map(p => [p[0], p[1], side * p[2]]); };
    const rs = ss.map(ring).reverse(), n = rs[0].length, rows = Array.from({ length: n }, (_, j) => rs.map(r => r[j]));
    m.style(HAZE, M.hull); for (const seg of [[0, 4], [3, 6], [5, 7]]) m.grid(rows.slice(...seg), { flip: side < 0 });
    for (const [r, f] of [[rs[0], side < 0], [rs[rs.length - 1], side > 0]]) { const c = [r[0][0], 17.7, r[0][2]]; for (let i = 0; i < n - 2; i++) f ? m.tri(c, r[i], r[i + 1]) : m.tri(c, r[i + 1], r[i]); }
  }
  // galleries and openings cut into the sponsons (boat bays, sponson decks) — dark recesses with a lit interior
  const R = rng(7), bay = (s0, s1, y0, y1, side, lit = true) => { const x0 = X(s1), x1 = X(s0), z = Math.max(hbAt((x0 + x1) / 2, (y0 + y1) / 2), (side > 0 ? stbd : port)((s0 + s1) / 2) - .5) + .03; const c = .45;
    m.style(0x101314, M.black); m.at(0, 0, 0, () => { const p = [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]]; for (let i = 1; i < 7; i++) m.tri([p[0][0], p[0][1], z], [p[i][0], p[i][1], z], [p[i + 1][0], p[i + 1][1], z]); if (lit) { m.style(0xff9a3a, M.lamp); m.box(x0 + .8, y1 - .75, z, x1 - .8, y1 - .5, z + .05); m.style(0x6d4b2a, M.lamp); m.box(x0 + .7, y0 + .5, z, x1 - .7, y1 - 1, z + .02); m.style(HAZE_D, M.paint); for (let x = x0 + 1.4; x < x1 - 1; x += 1.7) m.bar([x, y0 + .1, z + .1], [x, y0 + 1.1, z + .1], .06); m.bar([x0 + .2, y0 + 1.1, z + .1], [x1 - .2, y0 + 1.1, z + .1], .07); } }, 0, 0, 0, 1, side < 0); };
  for (const [s0, s1, y0, y1, side] of BAYS) { // recessed rooms behind the plating, lit by their own lamps
    const x0 = X(s1), x1 = X(s0), zo = (side > 0 ? stbd : port)((s0 + s1) / 2) - .45, zi = Math.max(hbAt((x0 + x1) / 2, y0) + .1, zo - 9), Z = v => side * v, e = .3; m.style(0xc9c4b4, M.room);
    const q = (a, b, c, d) => side > 0 ? m.quad(a, b, c, d, 1.1) : m.quad(b, a, d, c, 1.1);
    q([x0 - e, y0 - .1, Z(zi)], [x1 + e, y0 - .1, Z(zi)], [x1 + e, y1 + e, Z(zi)], [x0 - e, y1 + e, Z(zi)]); m.style(0x7d7a70, M.room); q([x0 - e, y0 - .1, Z(zo)], [x1 + e, y0 - .1, Z(zo)], [x1 + e, y0 - .1, Z(zi)], [x0 - e, y0 - .1, Z(zi)]); m.style(0xb5b0a2, M.room); q([x0 - e, y1 + e, Z(zi)], [x1 + e, y1 + e, Z(zi)], [x1 + e, y1 + e, Z(zo)], [x0 - e, y1 + e, Z(zo)]); q([x0 - e, y0 - .1, Z(zo)], [x0 - e, y0 - .1, Z(zi)], [x0 - e, y1 + e, Z(zi)], [x0 - e, y1 + e, Z(zo)]); q([x1 + e, y0 - .1, Z(zi)], [x1 + e, y0 - .1, Z(zo)], [x1 + e, y1 + e, Z(zo)], [x1 + e, y1 + e, Z(zi)]);
    const n = Math.max(1, Math.round((x1 - x0) / 3.2)); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + .5) / n); m.style(0xffc37a, M.glow).cbox(x, y1 + .18, Z(lerp(zi, zo, .55)), 1.1, .08, .35); LAMPS.push([x, y1 - .05, Z(lerp(zi, zo, .55)), 9]); }
    m.style(0x8f8c80, M.room); for (let i = 0; i < n * 2; i++) { const x = lerp(x0 + .5, x1 - .5, R()), h = .6 + R() * 1.8, w = .5 + R() * 1.4; m.style([0x9a9684, 0x6f7a78, 0xa3482c, 0x586a5c, 0xb08a3a][R() * 5 | 0], M.room).box(x - w / 2, y0 - .1, Z(zi), x + w / 2, y0 - .1 + h, Z(zi + .5 + R() * 1.2), { step: .8 }); } for (let i = 0; i < 3; i++) m.style(0x8a8a80, M.room).bar([x0 - e, y1 - .1 - i * .28, Z(zi + .12)], [x1 + e, y1 - .1 - i * .28, Z(zi + .12)], .13);
    m.style(HAZE_D, M.paint); for (let x = x0 + .2; x < x1; x += 1.7) m.bar([x, y0, Z(zo + .02)], [x, y0 + 1.05, Z(zo + .02)], .055); for (const h of [.55, 1.05]) m.bar([x0, y0 + h, Z(zo + .02)], [x1, y0 + h, Z(zo + .02)], .05); if (s1 - s0 > 25 && side > 0) { m.style(0xb9bdb8, M.room); const rows = []; for (let j = 0; j <= 4; j++) { const a = j / 4 * Math.PI; rows.push(Array.from({ length: 9 }, (_, i) => { const u = i / 8, x = lerp(x0 + 1, x1 - 1, u), w = Math.sin(Math.PI * Math.min(1, u * 1.15 + .08)) * 1.1; return [x, y0 + .9 - Math.sin(a) * .75, Z(zo - 2.2 + Math.cos(a) * w)]; })); } m.grid(rows, { flip: side > 0 }); m.grid(rows, { flip: side < 0 }); }
  }
  const vent = (s0, s1, y, side) => bay(s0, s1, y - .45, y + .45, side, false);
  for (let s = 380; s < 860; s += 19 + R() * 34) if (R() < .85) vent(s, s + 5 + R() * 13, R() < .6 ? 14.6 : 12.9, -1); for (const s of [668, 690, 712, 728, 742, 768, 792, 806, 820, 530, 548, 562]) vent(s, s + 6 + R() * 6, R() < .5 ? 14.9 : 14.2, 1);
  // mooring chocks and portholes along the bow
  for (let s = 95; s < 235; s += 17) for (const side of [1, -1]) { const x = X(s), y = 13.4, z = side * (hbAt(x, y) + .02); m.style(BLACK, M.black).cyl([x, y, z - side * .3], [x, y, z + side * .06], .34, .34, 10); }
  // anchors and hawsepipes
  m.open(40); for (const side of [1, -1]) { const x = X(66), y = 10.4, z = side * hbAt(x, y); m.style(0x3a3f42, M.metal); m.at(x, y, z + side * .35, () => { m.cyl([0, -1.6, 0], [0, 1.9, -side * .2], .28, .34, 8); m.cyl([-1.5, -1.6, 0], [1.5, -1.6, 0], .42, .42, 8); for (const k of [-1, 1]) { m.quad([k * 1.35 - .35, -1.6, .25], [k * 1.35 + .35, -1.6, .25], [k * 1.35 + .1, .7, .55], [k * 1.35 - .1, .7, .55]); m.quad([k * 1.35 + .35, -1.6, -.25], [k * 1.35 - .35, -1.6, -.25], [k * 1.35 - .1, .7, .3], [k * 1.35 + .1, .7, .3]); m.bar([k * 1.35, -1.6, .2], [k * 1.35, .8, .5], .3); } }, 0, 0, side * -.35); m.style(BLACK, M.black).cyl([x, y + 1.6, z - side * .6], [x, y + 1.7, z + side * .14], .85, .85, 14); } m.close();
  m.style(BLACK, M.black).cyl([warp(STEM, 13.6) - 1.1, 13.6, 0], [warp(STEM, 13.6) + .12, 13.7, 0], .8, .8, 14); // bullnose
  // bilge keels
  for (const side of [1, -1]) { m.style(HAZE, M.hull); const a = between(-55, 62, 6), rows = [a.map(x => [x, -8.7, side * (hb(x, -8.7) - .05)]), a.map(x => [x, -9.5, side * (hb(x, -8.7) + .75)])]; m.grid(rows, { flip: side > 0 }); m.grid(rows, { flip: side < 0 }); }
}

function runningGear(m) {
  const specs = [[P.prop, -13.4, -134.5, -6.4], [P.prop + 1, -5.6, -145.5, -6.9], [P.prop + 2, 5.6, -145.5, -6.9], [P.prop + 3, 13.4, -134.5, -6.4]], R = 3.2;
  for (const [part, z, x, y] of specs) {
    const dir = z < 0 ? -1 : 1; m.style(0xb08a4e, M.bronze, part);
    m.cyl([x + .9, y, z], [x - .7, y, z], .62, .56, 18, false, 2); m.cyl([x - .7, y, z], [x - 1.9, y, z], .56, .06, 18, true, 5);
    for (let b = 0; b < 5; b++) { const front = [], N = 9, C = 7; for (let j = 0; j <= N; j++) { const f = j / N, r = lerp(.5, R, f), ch = (Math.sin(Math.PI * Math.pow(f, .78) * .93) * 1.85 + .55 * (1 - f)) * (f > .97 ? .35 : 1), pitch = Math.atan2(.95 * R, 2.2 * r) * .95, skew = .5 * f * f, row = []; for (let i = 0; i <= C; i++) { const u = (i / C - .5) * ch, th = b * Math.PI * 2 / 5 + dir * (skew + u * Math.cos(pitch) / Math.max(r, .6)), ax = u * Math.sin(pitch) - f * .35; row.push([x + ax, y + Math.cos(th) * r, z + Math.sin(th) * r]); } front.push(row); } m.grid(front, { flip: dir > 0 }); m.grid(front.map(r => r.map(p => [p[0] - .07, p[1], p[2]])), { flip: dir < 0 }); }
    m.style(0x6e2f28, M.hull, 0); const len = Math.abs(z) > 10 ? 27 : 22; m.style(0x8c9295, M.metal, 41).cyl([x + 1, y, z], [x + len, y + .5, z * .985], .42, .42, 12, false, 4);
    const strut = (sx, w) => { m.style(HAZE, M.hull, 41); const hy = -T(sx) + .4; for (const k of [-1, 1]) { const top = [sx + .6, Math.min(hy + 1.4, -.6), z + k * 2.6]; for (const t of [0, .5]) m.bar([sx + t, y, z], [top[0] + t, top[1], top[2]], w); } m.cyl([sx - .8, y, z], [sx + 1.1, y, z], .72, .72, 14); }; strut(x + 2.1, .5); strut(x + 13, .42);
  }
  for (const z of [-5.6, 5.6]) { m.style(HAZE, M.hull, P.rudder); const rows = []; for (let j = 0; j <= 6; j++) { const y = lerp(-1.9, -10.6, j / 6), c = lerp(6.6, 5.2, j / 6), row = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI * 2, u = (Math.cos(t) + 1) / 2, th = .5 * (Math.sqrt(u) - u * .72 - u * u * .28) * 1.55; row.push([-150.8 - u * c, y, z + (Math.sin(t) >= 0 ? 1 : -1) * th]); } rows.push(row); } m.grid(rows, { closed: true, flip: false }); const b = rows[6]; for (let i = 0; i < 8; i++) m.quad(b[i], b[i + 1], b[15 - i], b[16 - i]); m.style(HAZE, M.hull, 0).cyl([-153, -2.1, z], [-153, .6, z], .7, .7, 12); }
}

function deck(m) {
  // columns follow the outline; elevators are separate, movable plates
  const cut = s => { let zs = stbd(s), zp = -port(s); for (const e of ELEV) if (s > e.s0 - .01 && s < e.s1 + .01) { let i = e.inb; if (e.diag && s < e.diag) i = lerp(stbd(e.s0) / FT, e.inb, (s - e.s0) / (e.diag - e.s0)); if (e.side > 0) zs = i * FT; else zp = -i * FT; } return [zp, zs]; };
  const brk = uniq([...STBD_PTS, ...PORT_PTS].map(p => p[0]).concat(ELEV.flatMap(e => [e.s0 - .02, e.s0, e.s1, e.s1 + .02, e.diag || e.s0]), BX.map(S).filter(s => s > 0 && s < 1092)));
  const ss = []; for (let i = 0; i < brk.length - 1; i++) ss.push(...between(brk[i], brk[i + 1], 9).slice(0, -1)); ss.push(1092);
  const N = 26, y = s => D - 1.5 * Math.pow(clamp((s - 1078) / 14), 2) - .12 * Math.pow(clamp((5 - s) / 5), 2);
  m.style(0x3a3d3e, M.deck); const at = s => { const [a, b] = cut(s); return Array.from({ length: N + 1 }, (_, i) => [X(s), y(s), lerp(a, b, i / N)]); };
  m.grid(ss.map(at), { flip: true });
  // deck edge fascia and gallery-deck soffit
  m.style(HAZE, M.paint); for (const side of [1, -1]) { const r = ss.map(s => { const c = cut(s); return [X(s), y(s), side > 0 ? c[1] : c[0]]; }), low = ss.map((s, i) => [r[i][0], Math.max(Y.deckUnder - .1, r[i][1] - 1.6), r[i][2]]), inn = ss.map((s, i) => [r[i][0], low[i][1], side * Math.min(Math.abs(r[i][2]), Math.max(1.2, hbAt(X(s), 17.6) - .4))]); m.grid([r, low], { flip: side < 0 }); m.grid([low, inn], { flip: side < 0 }); }
  const [a0, b0] = cut(0), [a1, b1] = cut(1092); m.quad([X(0), 17.6, b0], [X(0), 17.6, a0], [X(0), y(0), a0], [X(0), y(0), b0], 3); m.quad([X(1092), 16.1, a1], [X(1092), 16.1, b1], [X(1092), y(1092), b1], [X(1092), y(1092), a1], 3);
  m.quad([X(24), 17.6, -10.6], [X(24), 17.6, 10.6], [X(0), 17.6, b0], [X(0), 17.6, a0], 4); m.quad([X(1092), 16.1, a1], [X(1080), 16.1, a1], [X(1080), 16.1, b1], [X(1092), 16.1, b1], 4);
  // elevators
  ELEV.forEach((e, k) => {
    m.part = P.elev + k; const o = (e.side > 0 ? stbd : port)((e.s0 + e.s1) / 2) + (e.side > 0 ? .7 : .5), g = .07, i = e.inb * FT + g, x0 = X(e.s1) + g, x1 = X(e.s0) - g, xd = e.diag ? X(e.diag) : x1, z = v => e.side * v;
    const plan = e.diag ? [[x0, i], [xd, i], [x1, stbd(e.s0) + .1], [x1, o], [x0, o]] : [[x0, i], [x1, i], [x1, o], [x0, o]];
    m.style(0x3a3d3e, M.deck); const rows = (e.diag ? [...between(x0, xd, 2.4).slice(0, -1), ...between(xd, x1, 2.4)] : between(x0, x1, 2.4)).map(x => { const zi = e.diag && x > xd ? lerp(i, stbd(e.s0) + .1, (x - xd) / (x1 - xd)) : i; return Array.from({ length: 9 }, (_, q) => [x, D, z(lerp(zi, o, q / 8))]); }); m.grid(rows, { flip: e.side < 0 });
    m.style(HAZE, M.paint); for (let q = 0; q < plan.length; q++) { const a = plan[q], b = plan[(q + 1) % plan.length], A = [a[0], 0, z(a[1])], B = [b[0], 0, z(b[1])], F = (p, y) => [p[0], y, p[2]]; e.side > 0 ? m.quad(F(B, 17.9), F(A, 17.9), F(A, D), F(B, D), 3) : m.quad(F(A, 17.9), F(B, 17.9), F(B, D), F(A, D), 3); }
    for (let x = x0 + 1; x <= x1 - .9; x += (x1 - x0 - 2) / 6) { const zi = e.diag && x > xd ? stbd(e.s0) - 3 : i + .4; m.style(HAZE_D).box(x - .16, 16.5, z(zi), x + .16, 17.9, z(o - .6), { step: 3 }); }
    for (const zz of [i + 1.4, lerp(i, o, .5), o - 1]) { m.box(x0 + .3, 16.3, z(zz - .2), (e.diag && zz < 30 ? xd : x1) - .3, 17.9, z(zz + .2), { step: 3 }); }
    m.quad(...(e.side > 0 ? [[x0, 17.88, i], [xd, 17.88, i], [x1, 17.88, o], [x0, 17.88, o]] : [[x0, 17.88, -o], [x1, 17.88, -o], [x1, 17.88, -i], [x0, 17.88, -i]]), 4);
    m.style(HAZE_D).rail([[x0 + .2, D - 1.15, z(o + .25)], [x1 - .2, D - 1.15, z(o + .25)]], 1.05, 2.2); m.part = 0;
  });
  // jet blast deflectors: hinged at the forward edge
  CATS.forEach((c, k) => { const [s0, s1, z0, z1] = c.jbd; m.part = P.jbd + k; for (let i = 0; i < 6; i++) { const a = lerp(z0, z1, i / 6) * FT + .06, b = lerp(z0, z1, (i + 1) / 6) * FT - .06; m.style(0x4d4c49, M.metal).box(X(s1), D - .16, a, X(s0), D + .035, b, { step: 1.6 }); } m.part = 0; });
  // arresting wires and sheaves
  m.open(23); const u = [1, 0, -LA.slope]; WIRES.forEach(s => { const zc = LA.z(s) * FT, xc = X(s), hw = 16.5, a = [xc - LA.slope * -hw * 1, D + .11, zc - hw], b = [xc + LA.slope * -hw * 1, D + .11, zc + hw]; m.style(0x23282a, M.metal); let prev = null; for (let i = 0; i <= 14; i++) { const p = mix3(a, b, i / 14); p[1] = D + .05 + .1 * Math.sin(i / 14 * Math.PI); if (prev) m.bar(prev, p, .07); prev = p; } for (const p of [a, b]) m.style(STEEL, M.metal).cyl([p[0], D, p[2]], [p[0], D + .17, p[2]], .55, .42, 12); }); m.close();
}

function edges(m) { // catwalks, nets, rafts, whips, sponson platforms
  const skip = (s, side) => ELEV.some(e => e.side === side && s > e.s0 - 2 && s < e.s1 + 2);
  for (const [side, edge, pts] of [[1, stbd, STBD_PTS], [-1, port, PORT_PTS]]) {
    const ss = uniq([...between(26, 1070, 12), ...pts.map(p => p[0]).filter(s => s > 26 && s < 1070)]); let run = [];
    const flush = () => { if (run.length > 1) { const w = 1.35, y = Y.deckUnder; m.style(HAZE_D, M.paint); const inn = run.map(s => [X(s), y, side * (edge(s) + .02)]), out = run.map(s => [X(s), y, side * (edge(s) + w)]); m.grid([inn, out], { flip: side < 0, flat: true }); m.grid([inn, out].map(r => r.map(p => [p[0], y - .16, p[2]])), { flip: side > 0, flat: true }); m.grid([out, out.map(p => [p[0], y - .3, p[2]])], { flip: side < 0, flat: true }); m.rail(out, 1.05, 2.6, .055); for (const p of out.filter((_, i) => i % 2)) m.bar([p[0], y - .1, p[2]], [p[0], y - 1.6, p[2] - side * 1.3], .12); } run = []; };
    for (const s of ss) { if (skip(s, side) || (side < 0 && s > 946 && s < 978) || (side > 0 && s > 668 && s < 832)) { flush(); continue; } run.push(s); } flush();
  }
  const raft = N(m, 25, (s, side, y, z, n = 1) => { m.style(RAFT, M.white); for (let i = 0; i < n; i++) m.cyl([X(s) - .72 + i * 1.75, y, side * z], [X(s) + .72 + i * 1.75, y, side * z], .36, .36, 9); m.style(DARK, M.paint); });
  for (let s = 548; s < 862; s += 6.1) if (!(s > 562 && s < 582) && !(s > 736 && s < 756)) for (const y of [17.15, 17.95]) raft(s, -1, y, port(s) + 1.95);
  for (let s = 672; s < 834; s += 6.1) if (!(s > 716 && s < 742)) for (const y of [16.9, 17.7]) raft(s, 1, y, stbd(s) + .9); for (let s = 300; s < 420; s += 6.4) if (s < 330 || s > 372) raft(s, 1, 17.2, stbd(s) + 1.95); for (let s = 516; s < 584; s += 6.2) raft(s, 1, 17.3, stbd(s) + 1.95); for (let s = 716; s < 742; s += 5.6) m.style(WHITE, M.white).box(X(s) - .75, 17.2, stbd(s) + .5, X(s) + .75, 18.1, stbd(s) + 1.3);
  // walkway outboard of the island
  m.style(HAZE_D, M.paint).box(X(834), 16.2, stbd(700) - .2, X(668), 16.45, stbd(700) + 1.6, { step: 3 }); m.rail([[X(834), 16.45, stbd(700) + 1.6], [X(668), 16.45, stbd(700) + 1.6]], 1.05, 2.4);
  // nets forward and around the angle
  const net = N(m, 24, (a, b, side) => { const n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2.4)), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), o = [d[1] / l * side, -d[0] / l * side]; m.style(0x5d6466, M.paint); for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + .94) / n), lerp(a[1], b[1], (i + .94) / n)], y = 18.2, w = 1.5, P1 = [p[0] + o[0] * w, y - .35, p[1] + o[1] * w], Q1 = [q[0] + o[0] * w, y - .35, q[1] + o[1] * w]; for (const [e, f] of [[[p[0], y, p[1]], P1], [P1, Q1], [Q1, [q[0], y, q[1]]]]) m.bar(e, f, .09); for (let k = 1; k < 4; k++) m.bar([lerp(p[0], q[0], k / 4), y, lerp(p[1], q[1], k / 4)], [lerp(P1[0], Q1[0], k / 4), y - .35, lerp(P1[2], Q1[2], k / 4)], .045); m.bar([lerp(p[0], P1[0], .5), y - .17, lerp(p[1], P1[2], .5)], [lerp(q[0], Q1[0], .5), y - .17, lerp(q[1], Q1[2], .5)], .045); } });
  net([X(0), -port(0)], [X(0), stbd(0)], 1); net([X(258), -port(258)], [X(340), -port(340)], -1); net([X(332), stbd(332)], [X(285), stbd(285)], -1); net([X(1092), -port(1092)], [X(1092), stbd(1092)], -1);
  // sponson platforms: plan polygons in feet [s, offset]
  const plat = N(m, 39, (poly, y0, y1, side, under = 2.4, rail = true) => { const p = poly.map(([s, o]) => [X(s), side * o * FT]); let ar = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar > 0) p.reverse(); const cz = p.reduce((s, q) => s + q[1], 0) / p.length, cx = p.reduce((s, q) => s + q[0], 0) / p.length; m.style(HAZE, M.hull).prism(p, y0, y1, { step: 3 }); const lo = p.map(q => [lerp(cx, q[0], .8), lerp(cz - side * 3.4, q[1], .3)]); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], A = lo[i], B = lo[(i + 1) % p.length]; m.quad([A[0], y0 - under, A[1]], [B[0], y0 - under, B[1]], [b[0], y0, b[1]], [a[0], y0, a[1]], 3); } if (rail) { m.style(HAZE_D, M.paint); m.rail([...p, p[0]].map(q => [q[0], y1, q[1]]), 1.05, 2); } });
  plat([[176, 52], [188, 82], [226, 82], [226, 52]], 12.6, 13.1, -1, 3.4); plat([[206, 50], [236, 74], [256, 74], [262, 50]], 12.6, 13.1, 1, 3.4);
  plat([[1022, 50], [1030, 86], [1080, 88], [1084, 50]], 10.4, 13.4, -1, 3); plat([[1034, 50], [1040, 76], [1074, 76], [1078, 50]], 13, 13.4, 1, 3); plat([[1064, 34], [1064, 66], [1098, 60], [1098, 34]], 7.9, 8.3, -1, 3); plat([[1064, 34], [1064, 66], [1098, 60], [1098, 34]], 7.9, 8.3, 1, 3);
  plat([[336, 126], [336, 148], [353, 148], [353, 126]], 15.4, 15.7, -1, 1.6); plat([[556, 118], [558, 146], [580, 146], [582, 118]], 14.9, 15.2, -1, 2); plat([[520, 118], [520, 136], [540, 136], [540, 118]], 14.9, 15.2, -1, 2); plat([[734, 120], [734, 134], [758, 134], [758, 120]], 15.6, 15.9, -1, 1); plat([[604, 118], [608, 142], [616, 142], [620, 118]], 15.4, 15.7, -1, 1.4); plat([[826, 121], [826, 136], [840, 136], [840, 121]], 15.4, 15.7, -1, 1.2);
  plat([[984, 64], [984, 104], [1008, 104], [1010, 62]], 14.4, 14.8, -1, 2.4);
  // LSO platform and windscreen
  m.open(27); plat([[962, 72], [962, 92], [984, 92], [984, 68]], 17.9, 18.2, -1, .6); m.style(BLACK, M.black).box(X(964), 18.2, -90 * FT, X(963), 20.2, -76 * FT); m.close();
  // improved Fresnel lens optical landing system on the port deck edge
  m.open(26); m.at(X(752), 18.5, -(port(752) + 1.4), () => { m.style(DARK, M.paint).cbox(0, .8, 0, .5, 2.4, .9); m.cbox(0, .7, 0, .35, .25, 6.4); for (let i = -7; i <= 7; i++) if (Math.abs(i) > 1) m.style(0x2bff8a, M.lamp).cbox(-.22, .7, i * .42, .12, .2, .22); for (let i = 0; i < 6; i++) m.style(i ? 0xffb02e : 0xff3b24, M.lamp).cbox(-.28, -.1 + i * .34, 0, .12, .24, .6); }); m.close();
  const dome = N(m, 31, (s, side, o, y, r, base = 1.2) => { m.style(HAZE, M.paint).cyl([X(s), y, side * o * FT], [X(s), y + base, side * o * FT], r * .72, r * .62, 14); m.style(WHITE, M.white).sphere(X(s), y + base + r * .55, side * o * FT, r, 20, r, -.55); });
  dome(568, -1, 135, 15.2, 2.1, .9); dome(996, -1, 92, 14.8, 2.4, .8); dome(344, -1, 140, 15.7, 1, .5); dome(530, -1, 129, 15.2, 1.15, .4); dome(833, -1, 129, 15.7, .85, .4); dome(1055, 1, 70, 13.4, .9, 1.2);
  // CIWS, RAM and Sea Sparrow launchers
  const ciws = N(m, 28, (s, side, o, y, face) => m.at(X(s), y, side * o * FT, () => { m.style(HAZE, M.paint).cyl([0, 0, 0], [0, .7, 0], 1.25, 1.1, 14); m.box(-.9, .7, -.75, .8, 1.9, .75); m.style(WHITE, M.white).cyl([0, 1.9, 0], [0, 3.35, 0], .62, .62, 16, false); m.sphere(0, 3.35, 0, .62, 16, .62, 0); m.style(BLACK, M.metal).cyl([.6, 1.35, 0], [2.5, 1.55, 0], .16, .13, 8); }, face));
  const ram = N(m, 29, (s, side, o, y, face) => m.at(X(s), y, side * o * FT, () => { m.style(HAZE, M.paint).cyl([0, 0, 0], [0, 1.1, 0], .9, .7, 12); m.at(0, 2, 0, () => { m.style(WHITE, M.white).cbox(0, 0, 0, 2.7, 1.5, 1.7); m.style(BLACK, M.black); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) m.cbox(1.36, -.52 + i * .35, -.62 + j * .31, .03, .24, .22); }, 0, .3); }, face));
  const sparrow = N(m, 30, (s, side, o, y, face) => m.at(X(s), y, side * o * FT, () => { m.style(HAZE, M.paint).cyl([0, 0, 0], [0, 1.2, 0], .95, .75, 12); m.at(0, 2.1, 0, () => { for (const k of [-1, 1]) { m.style(RAFT, M.white).cbox(0, 0, k * 1.15, 3.7, 1.5, 1.35); m.style(0x7d2f2a, M.paint); for (const a of [-.36, .36]) for (const b of [-.33, .33]) m.cbox(1.87, a, k * 1.15 + b, .04, .58, .54); } }, 0, .26); }, face));
  ciws(1088, 1, 50, 8.3, Math.PI); ciws(1088, -1, 50, 8.3, Math.PI); ram(196, -1, 71, 13.1, .9); sparrow(244, 1, 64, 13.1, -.7); sparrow(1052, -1, 74, 13.4, 2.4); ram(1066, 1, 64, 13.4, -2.4);
  const whip = N(m, 32, (s, side, h = 10.5, tilt = .1) => { const b = [X(s), 17.8, side * ((side > 0 ? stbd : port)(s) + 1.5)]; m.style(0x596063, M.paint).cyl(b, [b[0], b[1] + 1.2, b[2] + side * .15], .16, .12, 6); m.cyl([b[0], b[1] + 1.2, b[2] + side * .15], [b[0], b[1] + h, b[2] + side * (h * tilt + .15)], .07, .025, 5); });
  whip(18, 1, 11); whip(134, 1); whip(30, -1, 9, .5); whip(692, -1, 10, .9); whip(612, -1, 8, .15); whip(848, -1, 10, .6); whip(1010, 1, 9);
  // deck-edge lighting
  m.open(33); for (const [side, edge] of [[1, stbd], [-1, port]]) for (let s = 30; s < 1080; s += 24) if (!skip(s, side)) { const z = side * (edge(s) - .28); m.style(0x4a5052, M.paint).cyl([X(s), D, z], [X(s), D + .05, z], .17, .15, 12); m.style(0x6ea8ff, M.lamp).cyl([X(s), D + .05, z], [X(s), D + .1, z], .1, .09, 10); m.cyl([X(s), D + .1, z], [X(s), D + .13, z], .09, .04, 10); } m.close();
  // fantail interior
  m.open(34); m.style(0x565d60, M.paint).box(TRANSOM + 11, 8.3, -14, TRANSOM + 11.2, 15.7, 14, { step: 3 }); m.box(TRANSOM + .05, 8.2, -14.5, TRANSOM + 11, 8.4, 14.5, { step: 3 }); m.box(TRANSOM + .05, 15.2, -14.5, TRANSOM + 11, 15.4, 14.5, { step: 3 }); for (const z of [-9, -4, 1, 6, 11]) { m.style(0xffa24a, M.lamp).cbox(TRANSOM + 5, 15.1, z, 1.2, .12, .5); } m.style(HAZE_D, M.paint); m.rail([[TRANSOM + .1, 8.9, -12], [TRANSOM + .1, 8.9, 12]], 1.1, 2); for (const z of [-3, 3]) m.cbox(TRANSOM + 7, 9.6, z, 3.4, 2.4, 2); m.close();
}

export function seven(m, x, y, z, side, h) { // hull number on the island: 7.4 m numerals
  const w = h * .46, t = h * .105, place = (fn, dx) => m.at(x + dx * side, y, z, fn, side > 0 ? 0 : Math.PI);
  const poly = (pts, d) => { for (let i = 1; i < pts.length - 1; i++) m.tri([...pts[0], d], [...pts[i], d], [...pts[i + 1], d]); };
  for (const [c, g, d, mat] of [[0x0d0f10, .09, .02, M.paint], [0xf4f4ee, 0, .035, M.lamp]]) { m.style(c, mat);
    place(() => { poly([[-w / 2 - g, h - t - g], [w / 2 + g, h - t - g], [w / 2 + g, h + g], [-w / 2 - g, h + g]], d); poly([[-w * .28 - g, -g], [-w * .28 + t * 1.12 + g, -g], [w / 2 + g, h - t + g], [w / 2 - t * 1.15 - g, h - t + g]], d); }, -h * .33);
    place(() => { const N = 16, cx = 0, cy = h - w / 2, ro = w / 2 + g, ri = w / 2 - t - g; for (let i = 0; i < N; i++) { const a0 = lerp(Math.PI * 1.02, -.62, i / N), a1 = lerp(Math.PI * 1.02, -.62, (i + 1) / N), p = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; poly([p(a1, ri), p(a1, ro), p(a0, ro), p(a0, ri)], d); } const e = -.62, A = [Math.cos(e) * ro, cy + Math.sin(e) * ro], B = [Math.cos(e) * ri, cy + Math.sin(e) * ri]; poly([[-w / 2 - g, t * .9], [-w / 2 + t * 1.3 + g, t * .9], A, B], d); poly([[-w / 2 - g, -g], [w / 2 + g, -g], [w / 2 + g, t + g], [-w / 2 - g, t + g]], d); }, h * .33);
  }
}

function island(m) {
  const x0 = X(780), x1 = X(693), z0 = 22.2, z1 = 31.4; m.style(HAZE, M.paint);
  const house = (p, a, b, o = {}) => m.prism(p, D + a, D + b, { step: 2.4, ...o });
  const band = (p, a, b, from, lean = .22) => { // bridge windows: leaning glass with mullions, only forward of x = from
    m.style(0x16302b, M.glass); m.prism(p, D + a, D + b, { grow: lean, top: false, bottom: false }); const n = p.length; for (let i = 0; i < n; i++) { const A = p[i], B = p[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), k = Math.max(1, Math.round(L / 1.25)), cx = p.reduce((s, q) => s + q[0], 0) / n, cz = p.reduce((s, q) => s + q[1], 0) / n; for (let j = 0; j <= k; j++) { const q = [lerp(A[0], B[0], j / k), lerp(A[1], B[1], j / k)], l = Math.hypot(q[0] - cx, q[1] - cz), o = [(q[0] - cx) / l, (q[1] - cz) / l]; m.style(HAZE_D, M.paint).bar([q[0] + o[0] * .03, D + a, q[1] + o[1] * .03], [q[0] + o[0] * (lean + .03), D + b, q[1] + o[1] * (lean + .03)], .15); } } m.style(HAZE, M.paint); };
  const lip = (p, y, g = .75, rail = true) => { const n = p.length, cx = p.reduce((s, q) => s + q[0], 0) / n, cz = p.reduce((s, q) => s + q[1], 0) / n, o = p.map(q => { const l = Math.hypot(q[0] - cx, q[1] - cz); return [q[0] + (q[0] - cx) / l * g, q[1] + (q[1] - cz) / l * g]; }); m.style(HAZE_D, M.paint).prism(o, D + y - .14, D + y, { step: 2.5 }); if (rail) m.rail([...o, o[0]].map(q => [q[0], D + y, q[1]]), 1.05, 1.9, .05); m.style(HAZE, M.paint); };
  house(rect(x0, x1, z0, z1, 1.4), 0, 9.1, { top: false }); m.box(x0 - .1, D, z0 - .35, x1 + .1, D + 1.1, z0, { step: 3 });
  const t1 = rect(x0 - 5.6, x1 + 3.1, 20.9, 32.9, 2.6); house(t1, 9.1, 11.0); m.box(x0 - 5.6, D + 11, 21.2, x1 - 9, D + 13.4, 32.6, { step: 2.4 });
  const b1 = rect(x1 - 9, x1 + 2.7, 21.1, 32.7, 2.6); lip(rect(x1 - 9, x1 + 3.1, 20.9, 32.9, 2.6), 11.05, .55); band(b1, 11.15, 12.35); house(rect(x1 - 9.4, x1 + 3.0, 20.8, 33.0, 2.6), 12.35, 13.6);
  const t2 = rect(x0 + .6, x1 - 8.6, 21.8, 32.2); house(t2, 13.4, 16.1); const b2 = rect(x1 - 9, x1 + 2.9, 21.2, 32.6, 2.6); lip(b2, 13.65, .85); band(b2, 13.75, 15.05); house(rect(x1 - 9.4, x1 + 3.1, 20.9, 32.9, 2.6), 15.05, 16.2);
  const pf = rect(x1 - 9.6, x1 + 1.6, 19.2, 30.5, 2.2); lip(pf, 16.25, .7); band(pf, 16.35, 17.75, 0, .35); house(rect(x1 - 10, x1 + 1.9, 18.9, 30.8, 2.2), 17.75, 18.5); // primary flight control, cantilevered inboard
  house(rect(x0 + 3, x1 - 9.6, 22.4, 31.6), 16.1, 18.4); const roof = 18.45; m.style(HAZE_D, M.paint); m.rail([[x0 + 3, D + roof, 22.4], [x0 + 3, D + roof, 31.6], [x1 - 9.6, D + roof, 31.6]], 1.05, 1.9); m.rail([[x1 + 1.9, D + 18.5, 21], [x1 + 1.9, D + 18.5, 28.6], [x1 - .3, D + 18.5, 30.8], [x1 - 10, D + 18.5, 30.8]], 1.05, 1.9); m.rail([[x0 - 5.6, D + 13.4, 32.6], [x0 - 5.6, D + 13.4, 21.2]], 1.05, 1.9);
  // doors, vents, ladders, louvres
  m.style(DARK, M.paint); for (const x of [x0 + 4, x0 + 12, x0 + 20]) { m.box(x, D + 1.2, z0 - .06, x + .85, D + 3.1, z0); m.box(x, D + .3, z1, x + .85, D + 2.2, z1 + .06); } for (let i = 0; i < 10; i++) m.box(x0 + 2 + i * 2.3, D + 4.6 + (i % 3) * 1.1, z0 - .05, x0 + 3.1 + i * 2.3, D + 5.1 + (i % 3) * 1.1, z0); m.style(BLACK, M.black).box(x0 - 2.5, D + 11.4, 32.6, x0 + 9, D + 12.2, 32.66); m.box(x0 + 2, D + 14.1, 32.2, x0 + 13, D + 14.9, 32.26); m.box(x0 + 2, D + 14.1, 21.74, x0 + 13, D + 14.9, 21.8); m.box(x0 - 2, D + 11.6, 21.14, x0 + 8, D + 12.4, 21.2);
  m.style(HAZE_D, M.paint); for (const [x, y, z, sx, sy, sz] of [[x0 + 7, 9.6, 33.6, 3.2, 2.2, 1.6], [x0 + 1, 13.4 + 1.2, 23.4, 2.4, 2.4, 2.4], [x0 + 5, 18.4 + .8, 24, 2, 1.6, 2], [x0 + 8.5, 18.4 + .6, 29.6, 2.6, 1.2, 2], [x1 - 13, 18.4 + .7, 24, 1.8, 1.4, 1.6]]) m.cbox(x, D + y, z, sx, sy, sz, { step: 2 });
  // SLQ-32 panels, forward sponson and lights on the base
  m.open(43); for (const s of [-1, 1]) m.at(x1 + 1, D + 8.2, s > 0 ? 32.4 : 21.4, () => { m.style(HAZE_D, M.paint).cbox(0, 0, 0, 2.2, 1.5, 1.5, { step: 1 }); m.style(0x3c4244, M.paint).cbox(1.12, .1, 0, .05, .9, 1); }); m.close();
  m.style(HAZE_D, M.paint).box(x1, D + 6.6, 25, x1 + 6.2, D + 6.8, 31, { step: 2 }); m.rail([[x1, D + 6.8, 25], [x1 + 6.2, D + 6.8, 25], [x1 + 6.2, D + 6.8, 31], [x1, D + 6.8, 31]], 1.05, 1.6); m.bar([x1, D + 3.6, 28], [x1 + 5.4, D + 6.6, 28], .3); m.style(WHITE, M.white).cyl([x1 + 4.6, D + 6.8, 28.6], [x1 + 4.6, D + 8, 28.6], .75, .75, 14, false); m.sphere(x1 + 4.6, D + 8, 28.6, .75, 16, .75, 0);
  m.open(44); seven(m, (x0 + x1) / 2 + 2.6, D + 1.35, z1 + .02, 1, 7.2); seven(m, (x0 + x1) / 2 - 2, D + 1.35, z0 - .02, -1, 7.2); m.close();
  for (const [x, z, s] of [[x0 + 2, z0, -1], [x0 + 9, z0, -1], [x0 + 17, z0, -1], [x0 + 24, z0, -1], [x0 + 3, z1, 1], [x0 + 22, z1, 1]]) m.style(0xffa03c, M.lamp).cbox(x, D + 8.7, z + s * .5, .8, .3, .5);
  // satellite radomes
  const dome = N(m, 31, (x, z, y, r, h) => { m.style(RAFT, M.white).cyl([x, D + y, z], [x, D + y + h, z], r * .95, r, 16, false); m.style(WHITE, M.white).sphere(x, D + y + h, z, r, 18, r, 0); });
  dome(x1 - .6, 28.4, 18.5, .95, 1.7); dome(x1 - 3.2, 29.4, 18.5, 1.05, 2.4); dome(x0 + 4.4, 30, 18.4, .95, 1.6); dome(x0 + 6.8, 30.2, 18.4, 1.05, 2.4); dome(x1 - 1, 22.4, 18.5, .7, 1.1);
  // main mast
  m.open(36); const mx = x0 + 14.4, mz = 27.2, y = h => D + h; m.style(HAZE, M.paint).cyl([mx, y(16), mz], [mx, y(31), mz], .95, .72, 14, false, 6); m.cyl([mx, y(31), mz], [mx, y(37.2), mz], .62, .5, 12, true, 2); for (const k of [-1, 1]) { m.cyl([mx - 4.2, y(18.4), mz + k * 2.4], [mx, y(27.5), mz], .3, .24, 8); } m.close();
  const yard = N(m, 36, (h, lx, lz) => { m.style(HAZE_D, M.paint).bar([mx - lx, y(h), mz], [mx + lx, y(h), mz], .42); m.bar([mx, y(h), mz - lz], [mx, y(h), mz + lz], .42); for (const [a, b] of [[lx, 0], [-lx, 0], [0, lz], [0, -lz]]) m.bar([mx + a * .72, y(h), mz + b * .72], [mx, y(h - 3), mz], .16); m.cbox(mx, y(h) + .08, mz, 3.4, .12, 3.4); m.rail([[mx - 1.7, y(h) + .1, mz - 1.7], [mx + 1.7, y(h) + .1, mz - 1.7], [mx + 1.7, y(h) + .1, mz + 1.7], [mx - 1.7, y(h) + .1, mz + 1.7], [mx - 1.7, y(h) + .1, mz - 1.7]], 1, 1.7); m.rail([[mx, y(h) + .2, mz - lz], [mx, y(h) + .2, mz + lz]], .9, 2.2, .04); for (const [a, b] of [[lx, 0], [-lx, 0], [0, lz], [0, -lz], [0, lz * .7], [0, -lz * .7]]) { m.cyl([mx + a, y(h), mz + b], [mx + a, y(h + 2.6), mz + b], .07, .03, 5); m.style(0x3a4042).cbox(mx + a, y(h) - .35, mz + b, .5, .5, .5); m.style(HAZE_D); } });
  m.open(36); yard(30, 7.2, 8.8); yard(35.4, 6, 7.4); m.style(WHITE, M.white).cyl([mx, y(35.5), mz], [mx, y(37.4), mz], .8, 1.1, 14); m.close(); m.open(45); m.style(0xaeb7b9, M.white).sphere(mx, y(39.2), mz, 2, 24, 2); m.close(); m.open(36); m.style(HAZE_D, M.paint).cyl([mx - 6, y(35.4), mz], [mx - 6, y(42.4), mz], .16, .1, 8); m.cyl([mx - 6, y(42.4), mz], [mx - 6, y(43), mz], .7, .7, 12); m.cyl([mx - 6, y(41.4), mz], [mx - 6, y(41.8), mz], .45, .45, 10); m.bar([mx - 6, y(38.4), mz], [mx - .6, y(35.6), mz], .16); m.close();
  for (const [h, dx, dz, w] of [[25.4, 2.4, 0, 2.6], [23, -2.6, 0, 2.4], [27.6, 0, 2.2, 2]]) { m.style(HAZE_D, M.paint).cbox(mx + dx * .6, y(h), mz + dz * .6, w + Math.abs(dx) * .7, .16, 2.2 + Math.abs(dz) * .7); m.rail([[mx + dx * 1.3 - w / 2, y(h), mz - 1.1], [mx + dx * 1.3 + w / 2, y(h), mz - 1.1]], 1, 1.3); }
  m.at(mx + 2.8, y(25.6), mz, () => { m.style(DARK, M.paint).cyl([0, 0, 0], [0, 1, 0], .3, .3, 8); m.part = P.nav; m.style(HAZE, M.paint).cbox(0, 1.25, 0, .3, .45, 2.8); m.part = 0; }); m.at(mx - 3.2, y(23.1), mz, () => { m.style(DARK, M.paint).cyl([0, 0, 0], [0, .9, 0], .4, .35, 8); m.style(RAFT, M.white); const rows = []; for (let j = 0; j <= 5; j++) rows.push(Array.from({ length: 9 }, (_, i) => { const u = (i / 8 - .5) * 3.4, v = (j / 5 - .5) * 1.8; return [-.7 + (u * u + v * v) * .22, 1.9 + v, u]; })); m.grid(rows); m.grid(rows, { flip: true }); });
  m.style(0x39708f, M.lamp); for (const h of [31.5, 33.4, 36]) m.style(0xfff1d0, M.lamp).cbox(mx + .8, y(h), mz, .22, .3, .3); m.style(0xff3a24, M.lamp).cbox(mx, y(41.4), mz, .3, .3, .3);
  // SPS-48E: tilted planar array forward of the mast
  m.at(mx + 7, y(18.4), mz - .4, () => { m.style(HAZE_D, M.paint).cyl([0, 0, 0], [0, 1.9, 0], .9, .7, 14); m.part = P.sps48; m.style(HAZE_D, M.paint).cbox(0, 2.1, 0, 1.6, .5, 1.6); m.at(-.1, 4.9, 0, () => { m.style(0x43494c, M.paint).cbox(0, 0, 0, .4, 5.1, 4.9, { step: 1.2 }); m.style(0x5a6265, M.paint); for (let i = -9; i <= 9; i++) m.cbox(.22, i * .26, 0, .05, .07, 4.7); for (const z of [-1.6, 0, 1.6]) m.bar([-.25, -2.2, z], [-.9, .9, z], .16); m.box(-1.1, -1.4, -1.8, -.2, .8, 1.8); }, 0, .3); m.part = 0; });
  // separate radar mast aft, carrying the SPS-49
  m.open(37); const ax = X(803), az = 30.6; m.style(HAZE, M.paint).box(ax - 1.9, D, az - 1.9, ax + 1.9, D + 9.6, az + 1.9, { step: 2 }); m.style(HAZE_D).truss([ax, D + 9.6, az], [ax, D + 18.4, az], 3.4, 5, .16, .62); for (const s of [-1, 1]) { const rows = []; for (let j = 0; j <= 4; j++) { const r = lerp(.9, 3.7, j / 4); rows.push(Array.from({ length: 19 }, (_, i) => { const t = i / 18 * Math.PI * 2; return [ax + Math.cos(t) * r, D + 11.6 + Math.pow(j / 4, 1.6) * 1.9, az - Math.sin(t) * r]; })); } m.style(HAZE, M.paint).grid(rows, { closed: true, flip: s > 0 }); } m.close();
  m.open(37); m.style(HAZE_D, M.paint).cbox(ax, D + 18.5, az, 5.2, .2, 4.6); m.rail([[ax - 2.6, D + 18.6, az - 2.3], [ax + 2.6, D + 18.6, az - 2.3], [ax + 2.6, D + 18.6, az + 2.3], [ax - 2.6, D + 18.6, az + 2.3], [ax - 2.6, D + 18.6, az - 2.3]], 1, 1.8); m.cyl([ax + 2.4, D + 18.6, az + 2], [ax + 2.4, D + 25.4, az + 2], .1, .06, 6); m.cyl([ax, D + 18.6, az], [ax, D + 20.2, az], .6, .5, 12); m.close();
  m.part = P.sps49; m.at(ax, D + 20.2, az, () => { m.style(HAZE_D, M.paint).cbox(0, .3, 0, 1.2, .6, 1.2); const pt = (u, v) => [-1 + u * u * .07 + v * v * .11, 2.6 + v, u], W2 = 3.7, H2 = 1.7; for (let j = 0; j <= 7; j++) { const v = lerp(-H2, H2, j / 7); for (let i = 0; i < 8; i++) m.bar(pt(lerp(-W2, W2, i / 8), v), pt(lerp(-W2, W2, (i + 1) / 8), v), .07); } for (let i = 0; i <= 10; i++) { const u = lerp(-W2, W2, i / 10); for (let j = 0; j < 3; j++) m.bar(pt(u, lerp(-H2, H2, j / 3)), pt(u, lerp(-H2, H2, (j + 1) / 3)), .06); } m.bar([0, .6, 0], [1.9, 1.7, 0], .16); m.cbox(1.9, 1.9, 0, .35, .5, 1); for (const u of [-2, 0, 2]) m.bar([0, .6, 0], pt(u, -.4), .11); }); m.part = 0;
  // flags: ensign gaff
  m.style(0x596063, M.paint).cyl([mx - 5.6, y(35), mz - .3], [mx - 7.4, y(38), mz - .3], .06, .04, 5);
  // yellow gear and crane parked in the island's lee
  m.open(38); m.at(X(796), D, 24.5, () => { m.style(0xc98f1e, M.paint).cbox(0, 1.1, 0, 7, 1.5, 3, { step: 1.5 }); m.cbox(-2, 2.4, 0, 2.2, 1.6, 2.4); m.style(0xb9b9ad).bar([2, 1.8, 0], [-1, 8.6, 0], .5); m.bar([-1, 8.6, 0], [4, 10.4, 0], .36); m.style(BLACK, M.black); for (const x of [-2.4, 2.4]) for (const z of [-1.5, 1.5]) m.cyl([x, .65, z - .25], [x, .65, z + .25], .65, .65, 12); }); m.close();
}

export function exterior() { const m = new Mesh(); for (const [id, f] of [[20, hull], [20, runningGear], [21, deck], [24, edges], [35, island]]) { m.open(id); f(m); m.close(); } return m; }

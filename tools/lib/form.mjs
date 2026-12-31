// The shape of the ship: hull lines and the flight-deck plan.
// Deck coordinates were read off a rectified overhead photograph (US Navy 060725-N-7981E-170).
import { FT, table, curve, clamp, smooth, lerp } from './mesh.mjs';
export const X = s => (546 - s) * FT;          // station in feet from the bow -> x in metres
export const S = x => 546 - x / FT;
export const Y = { keel: -11.3, wl: 0, fourth: 0.2, third: 2.9, second: 5.6, hangar: 8.3, gallery: 15.7, deck: 19.2, deckUnder: 17.7 };
const f = pts => { const t = table(pts); return s => t(s) * FT; };
export const STBD_PTS = [[0, 36], [10, 40], [60, 46.5], [100, 50], [150, 53.5], [215, 56], [262, 63.5], [285, 79], [305, 91], [332, 105], [345, 106], [423, 106], [508, 106], [588, 106], [660, 106], [838, 106], [912, 106], [920, 93], [935, 92], [1000, 83], [1020, 72], [1035, 64], [1075, 61], [1083, 56], [1092, 53]];
export const PORT_PTS = [[0, 39], [55, 47], [150, 52], [245, 60.5], [258, 69], [340, 129], [345, 130.5], [440, 129.5], [520, 119], [700, 120], [868, 122], [945, 123], [955, 124], [960, 101], [968, 74], [975, 66], [1092, 55]];
export const stbd = f(STBD_PTS), port = f(PORT_PTS);  // half-widths in metres at station s
// elevators: plan extents in feet. inb = inboard edge, side = +1 starboard
export const ELEV = [{ s0: 423, s1: 508, inb: 58, side: 1, diag: 455 }, { s0: 588, s1: 660, inb: 57, side: 1 }, { s0: 838, s1: 912, inb: 56, side: 1 }, { s0: 870, s1: 945, inb: 70, side: -1 }];
// landing area: centreline offset (feet, + starboard) at station s
export const LA = { slope: .149, z: s => (15 - (1092 - s) * .149), half: 30, outer: 40 };
export const CATS = [{ a: [18, 31], b: [370, 52], jbd: [413, 429, 38, 72] }, { a: [30, -23], b: [360, -13], jbd: [424, 440, -30, 5] }, { a: [335, -94], b: [690, -66], jbd: [727, 743, -80, -45] }, { a: [380, -103], b: [743, -107], jbd: [789, 805, -115, -91] }];
export const WIRES = [912, 868, 826, 785];

const entry = X(50), run = X(1085); export const STEM = entry, TRANSOM = run;
export function W(x) { // waterline half-breadth
  const e = clamp((entry - x) / 130), fwd = 1 - Math.pow(1 - e, 1.475), aft = 1 - .29 * Math.pow(clamp((-88 - x) / (-88 - run)), 2.1);
  return 20.42 * fwd * aft;
}
const keelAft = curve([[-164.5, 1.1], [-152, 2.6], [-138, 5.4], [-122, 8.6], [-104, 10.8], [-90, 11.3]]);
export function T(x) { const fw = entry - x; return Math.max(.05, Math.min(keelAft(x), 11.3 * Math.pow(clamp(fw / 11), .45))); }
export function top(x) { // half-breadth where the hull meets the gallery deck
  const s = S(x), e = clamp((X(7) - x) / 27), bow = (Math.min(stbd(clamp(s, 40, 1092)), port(clamp(s, 40, 1092))) - .9) * Math.pow(1 - Math.pow(1 - e, 2.6), .62);
  const mid = Math.max(W(x), 20.42 * smooth(45, 160, S(x) - 130) + 0);
  return s < 300 ? lerp(bow, Math.max(bow * .98, 20.42), smooth(120, 300, s)) : Math.max(lerp(20.42, 17.2, smooth(900, 1085, s)), Math.min(mid, 20.42) * .84);
}
// half-breadth of the main hull at (x, y); x is before the bow is raked forward
export function hb(x, y) {
  const w = W(x);
  if (y <= 0) { const d = -y / T(x); if (d >= 1) return 0; const e = clamp((entry - x) / 95), a = clamp((-95 - x) / 70), n = lerp(lerp(1.5, 9, smooth(0, 1, e)), 4, a), m = lerp(lerp(1.15, 2.1, e), 2, a); return w * Math.pow(1 - Math.pow(d, n), 1 / m); }
  const t = clamp(y / 15.7); return lerp(w, Math.max(w, top(x)), Math.pow(t, lerp(1.9, 1.2, smooth(30, 160, entry - x))));
}
export const rake = y => y > 0 ? (X(7) - entry) * Math.pow(y / 15.7, 1.4) : -3.2 * Math.pow(-y / 11.3, 1.6);
export const warp = (x, y) => x + rake(y) * Math.pow(clamp((x - 82) / (entry - 82)), 2);
export function unwarp(X_, y) { let x = X_; for (let i = 0; i < 6; i++) x = X_ - (warp(x, y) - x); return x; }
export const hbAt = (X_, y) => X_ > warp(entry, y) || X_ < run ? 0 : hb(Math.min(unwarp(X_, y), entry), y);
// sponsons: the sloped shelves that carry the overhanging deck. yk = height of the lower knuckle
export const SPONSON = {
  port: [{ s0: 238, s1: 868, yk: curve([[238, 16], [300, 11], [345, 7.4], [440, 3.6], [520, 2.9], [868, 2.9]]) }],
  stbd: [{ s0: 258, s1: 421, yk: curve([[258, 16], [300, 11], [345, 7.8], [421, 5.4]]) }, { s0: 511, s1: 585, yk: () => 5.2 }, { s0: 663, s1: 835, yk: () => 5.0 }, { s0: 914, s1: 1062, yk: curve([[914, 5.6], [960, 8.2], [1062, 10.5]]) }]
};
// construction blocks: erection units used by the "build" sequence
export const BX = [175, 140, 114, 88, 62, 36, 10, -16, -42, -68, -94, -120, -146, -175];
export const BY = [-3.4, 5.6, 15.7];

// boat bays and sponson decks cut through the outer plating: [s0, s1, y0, y1, side]
export const BAYS = [[676, 694, 8.9, 13.0, 1], [699, 711, 9.2, 12.8, 1], [731, 750, 8.9, 13.0, 1], [755, 783, 8.8, 13.2, 1], [789, 806, 9.0, 13.2, 1], [538, 556, 9.2, 12.9, 1], [940, 962, 11.4, 14.7, 1], [468, 508, 8.5, 11.5, -1], [750, 796, 8.6, 11.6, -1]];

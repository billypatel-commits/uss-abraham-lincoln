// Hangar openings: stations in feet from the bow, side, sill and lintel heights.
export const OPEN = [{ a: 429, b: 504, side: 1, y0: 8.9, y1: 14.9 }, { a: 592, b: 656, side: 1, y0: 8.9, y1: 14.9 }, { a: 842, b: 908, side: 1, y0: 8.9, y1: 14.9 }, { a: 874, b: 941, side: -1, y0: 8.9, y1: 14.9 }];
// Where the support gear stands in the hangar, clear of the parked aircraft: station, offset (feet), kind, colour, heading.
export function kitSpots() {
  let u = 9; const R = () => (u = u * 16807 % 2147483647) / 2147483647, out = []; for (let i = 0; i < 9; i++) R(); let n = 0;
  const BUSY = [[330, -24], [372, 18], [430, -26], [540, 14], [560, -28], [672, 20], [716, -24], [760, 22], [820, -26], [470, 24], [505, -26], [622, -26], [640, 20], [780, -26], [868, 18], [300, 24], [905, -20], [590, 26], [400, -4], [525, -6], [700, -4], [850, -4]];
  for (let s = 312; s < 958; s += 11.5) for (const o of [-43, -8, 5, 44]) { if (R() > .62 || Math.abs(o) > 40 && OPEN.some(q => q.side * o > 0 && s > q.a - 6 && s < q.b + 6)) continue; if (Math.abs(o) < 40 && BUSY.some(([a, b]) => Math.hypot((s - a) * .8, o - b) < 25)) continue; const k = n++ % 6; out.push({ s, o, k, c: n % 3, ry: (R() - .5) * .7 + (R() < .5 ? Math.PI : 0) }); }
  return out;
}

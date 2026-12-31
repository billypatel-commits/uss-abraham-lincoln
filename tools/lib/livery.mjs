// Painted markings are projected onto each aircraft from three flat drawings: top, port side, starboard side.
export const LIV = {
  hornet: { x0: -10.5, x1: 9.5, zh: 7, y1: 5.4, fold: [2.58, 4.15, -1.72] }, f35c: { x0: -8.8, x1: 8.1, zh: 6.8, y1: 5, fold: [2.34, 4.45, -1.62] },
  hawkeye: { x0: -9.2, x1: 9.3, zh: 4.6, y1: 6.4 }, seahawk: { x0: -10, x1: 7.6, zh: 2.6, y1: 5.6 }, osprey: { x0: -9.5, x1: 9, zh: 7.8, y1: 6.6 }
}; LIV.growler = { ...LIV.hornet };
export const livSize = (k, W = 2048) => { const l = LIV[k], s = W / (l.x1 - l.x0), a = Math.round(2 * l.zh * s), b = Math.round(l.y1 * s); return { W, H: a + 2 * b, a, b, s, f1: a / (a + 2 * b), f2: (a + b) / (a + 2 * b) }; };

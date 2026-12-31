import { exterior, P, LAMPS } from './lib/exterior.mjs'; import { bake, pack } from './lib/bake.mjs'; import { BX, BY, Y } from './lib/form.mjs';
const out = new URL('../public/models/', import.meta.url).pathname;
// erection units: 13 columns fore-and-aft x 4 tiers, then island, masts, running gear
export const block = ([x, y, z], part) => { if (part >= P.prop && part <= P.rudder) return 60; let i = 0; while (i < BX.length - 2 && x < BX[i + 1]) i++; if (y > Y.deck + .4 && z > 18 && x < -36 && x > -85) return y > Y.deck + 18.6 ? 62 : 61; let t = 0; while (t < 3 && y > BY[t]) t++; return i + t * 13; };
if (process.argv[1].endsWith('build-ship.mjs')) {
  const what = process.argv[2] || 'all'; console.time('ship');
  if (what === 'all' || what === 'ship') { const m = exterior(); await bake(m, { rays: 40, maxD: 26, lamps: LAMPS.flat(), lampMat: { 8: true } }); await pack(m, out + 'ship.bin', { block }); }
  if (what !== 'ship') { const { hangar, interior } = await import('./lib/interior.mjs'), lampMat = { 8: true }; if (what !== 'inner') { const h = hangar(); await bake(h, { rays: 32, maxD: 12, lamps: h.lamps, lampMat }); await pack(h, out + 'hangar.bin', { block }); } if (what === 'hangar') { console.timeEnd('ship'); process.exit(0); } const n = interior(); await bake(n, { rays: 20, maxD: 5, lamps: n.lamps, lampMat }); await pack(n, out + 'inner.bin', { block }); }
  console.timeEnd('ship'); process.exit(0);
}

import { TYPES, tractor, sailor } from './lib/aircraft.mjs'; import { bake, pack } from './lib/bake.mjs'; import { Mesh } from './lib/mesh.mjs';
const out = new URL('../public/models/', import.meta.url).pathname; console.time('air');
// a ground plane under parked aircraft gives them honest contact darkening
const ground = new Mesh(); ground.quad([-14, 0, 14], [14, 0, 14], [14, 0, -14], [-14, 0, -14]);
for (const [n, f] of Object.entries(TYPES)) for (const fold of [false, true]) { if (n === 'hornetF' && fold) continue; const m = f(fold); await bake(m, { rays: 36, maxD: 7, occluders: fold ? [m, ground] : [m] }); await pack(m, `${out}${n}${fold ? '-fold' : ''}.bin`); }
for (const [n, m] of [['tractor', tractor()], ['sailor', sailor()]]) { await bake(m, { rays: 24, maxD: 2 }); await pack(m, `${out}${n}.bin`); } console.timeEnd('air'); process.exit(0);

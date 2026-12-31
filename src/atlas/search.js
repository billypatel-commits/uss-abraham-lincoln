// Everything in the atlas that has a name.
import { TABS, SHIP, CATAPULT, GEARS, PLANT, AIRCRAFT, KINDS } from './text.js'; import { ROOMS } from '../../tools/lib/interior.mjs';
const BLURB = { ship: 'Every part, by name', inside: 'Cut her open', apart: 'Lift the decks off', catapult: 'Working model', gear: 'Working model', plant: 'Working model', jets: 'Six types, wings and all', land: 'Fly the approach', walk: 'First person' };
export function index() {
  const have = new Set(ROOMS.map(r => r[4])); have.add('hangar'); const L = TABS.map(([id, n]) => ({ tab: id, n, t: BLURB[id], where: BLURB[id], first: true })); const add = (tab, where, list) => { for (const p of list) L.push({ tab, k: p.k, i: p.i, n: p.n, t: p.t, where }); };
  add('ship', 'On the ship', SHIP); add('inside', 'Room inside the ship', Object.entries(KINDS).filter(([k]) => have.has(k)).map(([k, [n, t]]) => ({ k, n, t }))); add('catapult', 'Catapult', CATAPULT.parts); add('gear', 'Arresting gear', GEARS.parts); add('plant', 'Power plant', PLANT.parts); for (const [k, a] of Object.entries(AIRCRAFT)) { L.push({ tab: 'jets', k, n: a[0], t: a[1], where: 'Aircraft' }); add('jets', a[0], a[2].map((p, i) => ({ k, i, n: p.n, t: p.t }))); } return L;
}

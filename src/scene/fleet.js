// Aircraft, deck crew and vehicles: instanced, placed in deck coordinates (feet from the bow, feet off centreline).
import * as THREE from 'three'; import { loadMesh, solid } from './solid.js'; import { X, Y } from '../../tools/lib/form.mjs'; import { FT } from '../../tools/lib/mesh.mjs';
const base = import.meta.env.BASE_URL, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
export const JERSEY = { yellow: 0xe8b800, green: 0x1f7a3a, brown: 0x6b4423, blue: 0x1f55b5, purple: 0x5b2f91, red: 0xb3211d, white: 0xe9ece8 };
// heading: direction of the nose in degrees; 0 = bow, 90 = starboard
const h = d => -d * Math.PI / 180;
export const PARK = {
  'hornet-fold': [[82, 40, 216], [126, 42.5, 216], [170, 45, 216], [214, 46.5, 216], [258, 49, 217], [352, 92, 268], [388, 93, 271], [520, 94, 269], [553, 94, 272], [862, 92, 270], [898, 92, 268], [936, 78, 262], [478, 38, 330]],
  'growler-fold': [[300, 57, 224], [586, 94, 270], [972, 73, 252], [508, 32, 330]],
  'f35c-fold': [[422, 95, 269], [455, 94, 271], [488, 95, 270], [620, 93, 268], [1006, 62, 238]],
  'hawkeye-fold': [[652, 58, 92], [838, 58, 100], [690, 50, 88]], 'seahawk-fold': [[728, 58, 176], [748, 57, 178], [768, 57, 180], [560, 44, 0]], 'osprey-fold': [[612, 46, 262]],
  tractor: [[560, 70, 20], [640, 28, 200], [712, 46, 90], [820, 82, 0], [440, 62, 300], [330, 70, 250], [905, 62, 10], [776, 84, 90], [850, 36, 350]]
};
export const HANGAR = { 'hornet-fold': [[330, -24, 40], [372, 18, 215], [430, -26, 30], [540, 14, 200], [560, -28, 25], [672, 20, 205], [716, -24, 28], [760, 22, 210], [820, -26, 20]], 'f35c-fold': [[470, 24, 200], [505, -26, 35], [622, -26, 30], [640, 20, 212]], 'growler-fold': [[780, -26, 32], [868, 18, 205]], 'seahawk-fold': [[300, 24, 180], [905, -20, 0], [590, 26, 180]], tractor: [[400, -4, 0], [525, -6, 90], [700, -4, 0], [850, -4, 180]] };
export class Fleet {
  constructor(stage) { this.stage = stage; this.geo = {}; this.group = new THREE.Group(); this.deck = new THREE.Group(); this.hangar = new THREE.Group(); this.group.add(this.deck, this.hangar); stage.solids.add(this.group); }
  async load(names, onBytes) { await Promise.all(names.filter(n => !this.geo[n]).map(async n => { this.geo[n] = await loadMesh(`${base}models/${n}.bin`, onBytes); })); }
  matrix(s, o, deg, y = Y.deck + .04) { return new THREE.Matrix4().compose(P.set(X(s), y, o * FT), Q.setFromAxisAngle(UP, h(deg)), ONE); }
  build(group, table, y, opt = {}) { for (const [n, list] of Object.entries(table)) { if (!this.geo[n]) continue; const mat = solid(this.geo[n], { air: n !== 'tractor', ...opt }), im = new THREE.InstancedMesh(this.geo[n], mat, list.length); im.frustumCulled = false; list.forEach(([s, o, d], i) => im.setMatrixAt(i, this.matrix(s, o, d, y))); group.add(im); } }
  crew(list) { // [s, o, deg, jersey]
    const im = new THREE.InstancedMesh(this.geo.sailor, solid(this.geo.sailor), list.length); im.frustumCulled = false; const c = new THREE.Color(); list.forEach(([s, o, d, j], i) => { im.setMatrixAt(i, this.matrix(s, o, d)); c.setHex(JERSEY[j], THREE.NoColorSpace); im.setColorAt(i, c); }); this.deck.add(im); return this.people = im;
  }
  single(n, opt = {}) { const g = new THREE.Mesh(this.geo[n], solid(this.geo[n], { air: true, spin: true, own: opt.own })); g.frustumCulled = false; return g; }
}
export function deckCrew(seed = 4) { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, out = [], js = ['yellow', 'green', 'green', 'brown', 'brown', 'blue', 'purple', 'red', 'white', 'green']; const at = (a, b, c, d, n, set = js) => { for (let i = 0; i < n; i++) out.push([a + r() * (b - a), c + r() * (d - c), r() * 360, set[r() * set.length | 0]]); };
  at(340, 640, 40, 78, 34); at(700, 790, 40, 62, 16); at(330, 425, -56, -42, 6, ['green', 'yellow', 'white']); at(340, 425, 13, 26, 5, ['green', 'yellow', 'green']); at(690, 760, -120, -106, 6, ['green', 'yellow', 'white']); at(850, 960, 45, 80, 14); at(985, 1010, 34, 56, 5); at(90, 280, 24, 34, 12, ['brown', 'green', 'red', 'purple']); at(960, 975, -80, -72, 5, ['white', 'white', 'green']); at(780, 800, -88, -80, 3, ['green', 'yellow']); return out; }

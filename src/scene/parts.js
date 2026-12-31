// Pivots and animation for the moving parts of the ship.
import { U } from './glsl.js'; import { X, S, CATS, BAYS, Y, ELEV } from '../../tools/lib/form.mjs'; import { FT } from '../../tools/lib/mesh.mjs';
const D = Y.deck, mx = X(780) + 14.4;
export function initParts() {
  const p = U.uPart.value; CATS.forEach((c, i) => p[5 + i].set(X(c.jbd[0]), D, 0, 0)); p[9].set(X(803), D + 20.2, 30.6, 0); p[10].set(mx + 7, D + 18.4, 26.8, 0); p[11].set(mx + 2.8, D + 25.6, 27.2, 0);
  [[-134.5, -6.4, -13.4], [-145.5, -6.9, -5.6], [-145.5, -6.9, 5.6], [-134.5, -6.4, 13.4]].forEach((a, i) => p[12 + i].set(...a, 0));
  BAYS.forEach(([s0, s1, y0, y1, side], i) => U.uBays.value[i].set(X(s1), X(s0), (y0 + y1) / 2, side * (y1 - y0) / 2));
}
// rpm: shaft speed; elev: four deck-edge lifts (0 up .. 1 at hangar level); jbd: four deflectors (0 flat .. 1 raised)
export function animateParts(dt, { rpm = 90, elev = [0, 0, 0, 0], jbd = [0, 0, 0, 0] } = {}) {
  const p = U.uPart.value; for (let i = 0; i < 4; i++) { p[1 + i].w = -elev[i] * 10.9; p[5 + i].w = -jbd[i] * .88; } p[9].w += dt * .62; p[10].w += dt * 1.55; p[11].w += dt * 3.1; const w = rpm / 60 * 6.283 * dt; p[12].w -= w; p[13].w -= w; p[14].w += w; p[15].w += w;
}

// light spilling from the hangar openings (0-3), island deck floods (4-6); 7 is free for afterburners and welding
export function initLamps() {
  const p = U.uLampPos.value, c = U.uLampCol.value; [[466, 1], [624, 1], [875, 1], [908, -1]].forEach(([s, side], i) => { p[i].set(X(s), 11.5, side * 29, 9); c[i].setRGB(5.4, 1.9, .36); });
  [[640, -4], [765, -6], [900, -2]].forEach(([s, o], i) => { p[4 + i].set(X(s), D + 13, o, 17); c[4 + i].setRGB(.95, .62, .34); });
}

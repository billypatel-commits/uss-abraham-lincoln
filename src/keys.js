// One keyframe per page section. az: 0 ahead of the bow, 90 starboard, 180 astern, 270 port.
export const KEYS = [
  { id: 'hero', port: { at: [30, 18, 0], r: 250, az: 24, el: -1.2, yaw: 4.0, ms: [.02, .03], mr: 1 }, at: [10, 24, 0], r: 372, az: 51, el: -1.6, fov: 33, yaw: 4.52, exp: .86, shift: [0, -.045], ms: [0, .06], sea: .5, mr: .95 },
  { id: 'intro', at: [-42, 16, 8], r: 150, az: 104, el: 1.2, fov: 38, yaw: 4.55, exp: .74, shift: [.17, 0], sea: .5 },
  { id: 'scale', port: { az: 58, r: 395, el: 8, ms: [0, .06] }, at: [0, 14, 0], r: 405, az: 90, el: 4.5, fov: 37, sky: 'gold', yaw: 2.1, exp: 1.05, shift: [0, -.1], sea: .5, drift: .4 },
  { id: 'compare', port: { az: 40, r: 330, el: 20 }, at: [8, 10, 10], r: 400, az: 62, el: 21, fov: 35, sky: 'gold', yaw: 1.9, exp: 1.5, scale: 1, fleet: 0, shift: [.165, 0], sea: .45, speed: 0, wake: 0 },
  { id: 'keel', port: { az: 20, r: 140 }, at: [10, -6, 0], r: 165, az: 34, el: 15, fov: 44, sky: 'night', yaw: 3.9, exp: 1.25, warm: -2.1, dock: 1, build: .02, water: -13.6, flat: 1, speed: 0, wake: 0, fleet: 0, shift: [.15, 0], sea: 0 },
  { id: 'blocks', port: { az: 30, r: 190 }, at: [6, 2, 0], r: 215, az: 52, el: 13, fov: 44, sky: 'night', yaw: 3.9, exp: 1.25, warm: -2.1, dock: 1, build: .52, water: -13.6, flat: 1, speed: 0, wake: 0, fleet: 0, shift: [.15, 0], sea: 0 },
  { id: 'island', port: { az: 128, r: 150 }, at: [-30, 16, 6], r: 200, az: 118, el: 12, fov: 42, sky: 'night', yaw: 3.9, exp: 1.25, warm: -2.1, dock: 1, build: .93, water: -13.6, flat: 1, speed: 0, wake: 0, fleet: 0, shift: [.15, 0], sea: 0 },
  { id: 'float', port: { at: [60, 8, 0], r: 175, az: 14 }, at: [54, 8, 0], r: 246, az: 27, el: 7.5, fov: 44, sky: 'dawn', yaw: 3.7, exp: 1, dock: 1, build: 1.1, water: -.6, flat: .985, speed: 0, wake: 0, fleet: 0, shift: [.15, 0], sea: .3 },
  { id: 'cut', port: { az: 322, r: 220 }, at: [0, 5, 0], r: 262, az: 294, el: 7, fov: 36, yaw: 4.3, exp: 1.4, cut: -44, sea: .32, speed: 4, wake: .3, shift: [.1, 0], hardIn: 1 },
  { id: 'inside', port: { at: [6, 0, 0], r: 205, az: 268, el: 4, ms: [0, .1] }, at: [0, -3, 0], r: 338, az: 270, el: 3.5, fov: 34, yaw: 4.3, exp: 1.2, cut: 0, sea: .32, speed: 4, wake: .3, shift: [0, .06], drift: .3 },
  { id: 'reactor', at: [-39, -1, 4], r: 58, az: 262, el: 5, fov: 40, yaw: 4.3, exp: 1.1, cut: 0, sea: .32, speed: 4, wake: .3, shift: [.17, 0], drift: .5 },
  { id: 'props', port: { at: [-135, -6, 0], r: 34, az: 178 }, at: [-134, -6.5, 0], r: 36, az: 172, el: -8, fov: 46, sky: 'day', yaw: 3, exp: 2, sea: .5, speed: 8, wake: .6, shift: [.16, 0], hardIn: 1, rpm: 70 },
  { id: 'deck', port: { az: 204, r: 100 }, at: [30, 19, 4], r: 104, az: 218, el: 21, fov: 42, sky: 'day', yaw: 1.2, exp: 1, shift: [.12, 0], hardIn: 1 },
  { id: 'shot', at: [92, 21, -2], r: 84, az: 7, el: 8, fov: 44, sky: 'day', yaw: 2.0, exp: 1, shift: [.15, 0], ms: [.02, .2] },
  { id: 'trap', at: [-66, 21, -11], r: 78, az: 189, el: 8, fov: 44, sky: 'gold', yaw: .35, exp: 1.05, shift: [.13, 0], ms: [0, .2] },
  { id: 'wing', port: { r: 37, az: 30 }, at: [86, 22, -2], r: 34, az: 38, el: 9, fov: 34, sky: 'gold', yaw: 1.0, exp: 1.1, fleet: 0, shift: [.15, 0], hardIn: 1 },
  { id: 'crew', at: [-20, 9, 0], r: 66, az: 268, el: 5, fov: 42, yaw: 4.3, exp: .9, cut: 0, sea: .32, speed: 4, wake: .3, shift: [.16, 0], hardIn: 1 },
  { id: 'today', port: { at: [20, 16, 0], r: 250, az: 148, ms: [0, .04], el: 1.4 }, at: [0, 16, 0], r: 318, az: 128, el: 1.3, fov: 34, sky: 'dawn', yaw: 5.0, exp: 1, shift: [0, .03], sea: .16, speed: 0, wake: 0, fleet: 0, hardIn: 1 }
];

// Converts CC0 Poly Haven HDR captures into compact, log-encoded WebP half-panoramas plus lighting metadata.
import fs from 'node:fs'; import sharp from 'sharp'; import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'; import { FloatType } from 'three';
const dir = process.argv[2], out = new URL('../public/skies/', import.meta.url).pathname;
const SKIES = [['dusk', 'belfast_sunset_puresky', .30], ['day', 'kloofendal_48d_partly_cloudy_puresky', .62], ['gold', 'kloppenheim_06_puresky', .46], ['night', 'qwantani_moonrise_puresky', .085], ['dawn', 'industrial_sunset_02_puresky', .5]];
const meta = {};
const only = process.argv[3]?.split(','); const metaFile = new URL('../src/data/skies.json', import.meta.url); if (only && fs.existsSync(metaFile)) Object.assign(meta, JSON.parse(fs.readFileSync(metaFile)));
for (const [name, id, target] of SKIES.filter(s => !only || only.includes(s[0]))) {
  const b = fs.readFileSync(`${dir}/${id}.hdr`), l = new HDRLoader(); l.setDataType(FloatType); const t = l.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), { width: w, height: h, data } = t, ch = data.length / (w * h), H = h / 2;
  const px = (x, y) => { const i = (y * w + x) * ch; return [data[i], data[i + 1], data[i + 2]]; }, lum = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
  // sun: brightest blob in the upper hemisphere
  let best = [0, 0, 0]; for (let y = 0; y < H + 8; y += 2) for (let x = 0; x < w; x += 2) { const v = lum(px(x, y)); if (v > best[0]) best = [v, x, y]; }
  let wx = 0, wy = 0, ws = 0; const sunC = [0, 0, 0], R = Math.round(w / 186); for (let y = Math.max(0, best[2] - R); y < Math.min(H + 20, best[2] + R); y++) for (let dx = -R; dx < R; dx++) { const x = (best[1] + dx + w) % w, c = px(x, y), v = lum(c); if (v > best[0] * .2) { wx += dx * v; wy += y * v; ws += v; const da = Math.PI * 2 / w * Math.PI / h * Math.sin(Math.PI * (y + .5) / h); for (let k = 0; k < 3; k++) sunC[k] += c[k] * da; } }
  const sx = best[1] + wx / ws, sy = wy / ws, az = (sx / w) * Math.PI * 2, el = Math.PI / 2 - sy / h * Math.PI;
  // normalise exposure on the cosine-weighted sky average (sun removed)
  let sum = 0, wt = 0; const cap = Math.min(best[0] * .5, 60); for (let y = 0; y < H; y += 4) { const c = Math.cos(Math.PI / 2 - y / h * Math.PI), sa = Math.sin(Math.PI * y / h); for (let x = 0; x < w; x += 4) { sum += Math.min(lum(px(x, y)), cap) * sa * (.3 + Math.abs(c)); wt += sa * (.3 + Math.abs(c)); } } const gain = target / (sum / wt);
  const enc = v => Math.pow(v / (v + 1), 1 / 2.2) * 255, buf = Buffer.alloc(w * H * 3); let s = 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const c = px(x, y), i = (y * w + x) * 3, m = Math.max(...c) * gain, lim = m > 12 ? 12 / m : 1; for (let k = 0; k < 3; k++) buf[i + k] = Math.max(0, Math.min(255, Math.round(enc(c[k] * gain * lim) + rnd() - .5))); }
  // spherical harmonics (irradiance, order 2); the lower hemisphere is a dim sea bounce
  const sh = Array.from({ length: 9 }, () => [0, 0, 0]); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const th = Math.PI * (y + .5) / h, ph = (x + .5) / w * Math.PI * 2, d = [-Math.cos(ph) * Math.sin(th), Math.cos(th), -Math.sin(ph) * Math.sin(th)], da = Math.sin(th) * Math.PI / (h / 8) * Math.PI * 2 / (w / 8); let c = px(x, y < H ? y : Math.max(0, h - 1 - y)).map(v => Math.min(v * gain, 6)); if (y >= H) c = [c[0] * .1, c[1] * .14, c[2] * .17]; const B = [.282095, .488603 * d[1], .488603 * d[2], .488603 * d[0], 1.092548 * d[0] * d[1], 1.092548 * d[1] * d[2], .315392 * (3 * d[2] * d[2] - 1), 1.092548 * d[0] * d[2], .546274 * (d[0] * d[0] - d[1] * d[1])]; for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) sh[i][k] += c[k] * B[i] * da; }
  const f = v => +v.toFixed(4); meta[name] = { az: f(az), el: f(el), sun: sunC.map(v => f(v * gain)), sh: sh.map(c => c.map(f)) };
  await Promise.all([[8192, 84, ''], [4096, 84, '-m'], [2048, 82, '-s']].map(([W, q, sfx]) => sharp(buf, { raw: { width: w, height: H, channels: 3 } }).resize(W, W / 4, { fit: 'fill' }).webp({ quality: q, smartSubsample: true, effort: 5 }).toFile(out + name + sfx + '.webp')));
  console.log(name, 'sun el', (el * 57.3).toFixed(1), 'E', meta[name].sun, 'peak', best[0].toFixed(0));
}
fs.writeFileSync(new URL('../src/data/skies.json', import.meta.url), JSON.stringify(meta));

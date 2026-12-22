// Ray-cast every home window of the middle neighbourhood in a 3 x 3 patch against all buildings.
import { tileBoxes, TILE, P } from '../web/engine/params.js'; import fs from 'fs';
const DIRS = []; const NA = 24, NE = 9; // sky patches, CIE overcast weighting, cosine on a vertical window
for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { const el = (e + .5) / NE * Math.PI / 2, az = (a + .5) / NA * 2 * Math.PI; DIRS.push([Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az), (1 + 2 * Math.sin(el)) / 3 * Math.cos(el)]); }
const HZ = DIRS.reduce((s, d) => s + d[3] * d[1], 0);
function sun(day, h, lat) { const dec = 23.44 * Math.sin(2 * Math.PI * (day - 81) / 365) * Math.PI / 180, H = (h - 12) * 15 * Math.PI / 180, L = lat * Math.PI / 180;
  const el = Math.asin(Math.sin(L) * Math.sin(dec) + Math.cos(L) * Math.cos(dec) * Math.cos(H)); const n = Math.sin(dec) * Math.cos(L) - Math.cos(dec) * Math.sin(L) * Math.cos(H), e = -Math.cos(dec) * Math.sin(H); return [e, Math.sin(el), -n, el]; } // x east, z south
function hit(o, d, B) { for (const b of B) { let t0 = 1e-3, t1 = 1e9; for (const [p, v, a, c] of [[o[0], d[0], b.x, b.x + b.w], [o[1], d[1], b.y0, b.y1], [o[2], d[2], b.z, b.z + b.d]]) { if (Math.abs(v) < 1e-9) { if (p < a || p > c) { t0 = 1; t1 = 0; break; } continue; } let u = (a - p) / v, w = (c - p) / v; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); if (t0 > t1) break; } if (t0 <= t1) return true; } return false; }
function study(floors, podLv, vary = null) {
  const base = tileBoxes(floors, podLv, false, vary), all = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of base) all.push({ ...b, x: b.x + i * TILE, z: b.z + j * TILE });
  const homes = base.filter(b => b.type === 'home'), res = [];
  const suns = [172, 355].map(day => Array.from({ length: 25 }, (_, k) => sun(day, 6 + k * .5, 24)).filter(s => s[3] > .05));
  for (const b of homes) { const cx = b.x + b.w / 2, cz = b.z + b.d / 2, near = all.filter(o => o !== b && !(o.z === b.z && o.type === 'home' && Math.abs(o.x - b.x) < 64) && Math.abs(o.x + o.w / 2 - cx) < 330 && Math.abs(o.z + o.d / 2 - cz) < 330 && o.type !== 'pod');
    for (const side of [-1, 1]) for (let f = 0, nf = Math.round((b.y1 - b.y0) / P.storey.v); f < nf; f += floors > 12 ? 2 : 1) for (const fx of [.12, .5, .88]) {
      const o = [b.x + b.w * fx, b.y0 + f * P.storey.v + 1.6, side < 0 ? b.z - .05 : b.z + b.d + .05]; let v = 0;
      for (const d of DIRS) { const c = d[2] * side; if (c > 0 && !hit(o, d, near)) v += d[3] * c; }
      const hrs = suns.map(S => S.filter(s => s[2] * side > .02 && !hit(o, s, near)).length * .5); res.push({ f, vsc: 100 * v / HZ, side, hrs });
    } }
  const s = res.map(r => r.vsc).sort((a, b) => a - b), low = res.filter(r => r.f === 0).map(r => r.vsc);
  return { floors, windows: res.length, min: +s[0].toFixed(1), median: +s[s.length >> 1].toFixed(1), low: +(low.reduce((a, b) => a + b, 0) / low.length).toFixed(1), ok15: +(s.filter(x => x >= 15).length / s.length * 100).toFixed(1), ok27: +(s.filter(x => x >= 27).length / s.length * 100).toFixed(1), winterSunSouth: +(res.filter(r => r.side > 0).reduce((a, r) => a + r.hrs[1], 0) / res.filter(r => r.side > 0).length).toFixed(1), summerSunNorth: +(res.filter(r => r.side < 0).reduce((a, r) => a + r.hrs[0], 0) / res.filter(r => r.side < 0).length).toFixed(1), byFloor: Array.from({ length: floors }, (_, f) => { const a = res.filter(r => r.f === f); return a.length ? +(a.reduce((x, r) => x + r.vsc, 0) / a.length).toFixed(1) : null; }) };
}
const varied = study(8, 2, (c, o) => 1 + (c.i * 3 + c.j * 5 + (o > 20 ? 4 : 0)) % 7); console.log('varied skyline', varied.windows, varied.min, varied.median, varied.ok15, varied.ok27); fs.writeFileSync(new URL('../data/daylight_varied.json', import.meta.url), JSON.stringify(varied));
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : [3, 5, 8, 12, 16, 24];
const out = only.map(f => study(f, 2)); console.table(out.map(({ byFloor, ...r }) => r)); console.log(out.find(o => o.floors === 8)?.byFloor?.join(' '));
fs.writeFileSync(new URL('../data/daylight.json', import.meta.url), JSON.stringify(out));

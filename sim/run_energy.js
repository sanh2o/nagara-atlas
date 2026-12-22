// Solar and battery prices are set so that the Masdar 5.2 GW / 19 GWh plant costs its reported USD 6.1 billion.
// 8,760 hours of heat, light, pods, lifts and seawater, met only by solar panels and batteries. Weather: PVGIS typical year.
import fs from 'fs'; import os from 'os'; import { P, design } from '../web/engine/params.js';
const RAW = os.homedir() + '/nagaradata/raw/', D = design(), POP = P.pop.v;
const pop = JSON.parse(fs.readFileSync(new URL('../data/population.json', import.meta.url), 'utf8'));
const psat = T => 610.94 * Math.exp(17.625 * T / (T + 243.04)), hum = (T, rh) => .622 * rh * psat(T) / (101325 - rh * psat(T)); // kg/kg
const shape = a => { const s = a.reduce((x, y) => x + y) / 24; return a.map(v => v / s); };
const res = shape([.7,.6,.55,.5,.5,.6,.9,1.1,1,.9,.9,.9,1,.95,.9,.9,1,1.2,1.5,1.7,1.7,1.5,1.2,.9]), com = shape([.4,.35,.35,.35,.4,.5,.8,1.1,1.4,1.5,1.5,1.5,1.5,1.5,1.5,1.5,1.4,1.4,1.3,1.2,1,.8,.6,.5]), podS = shape(pop.hourPod.map(v => v + 1));
export function year(site, o = {}) {
  const w = JSON.parse(fs.readFileSync(RAW + `tmy_${site}.json`)).outputs.tmy_hourly, pv = JSON.parse(fs.readFileSync(RAW + `pv_${site}.json`)).outputs.hourly.map(h => h.P / 1000);
  const a = D.gfa, faç = .55 * a, win = .3 * faç, U = .3 * (faç - win) + 1.6 * win + .2 * (a / 9), oa = .42 * a / 3600 * 1.2 * (1 - .72); // facade m2/person; W/K; fresh air kg/s/person after heat and moisture recovery
  const load = new Float64Array(8760), parts = { cooling: 0, homes: 0, work: 0, pods: 0, lifts: 0, water: 0 };
  const m3 = (P.waterUse.v + P.waterOther.v) / 1000, desal = m3 * (1 - P.reuse.v), wkwh = desal * P.desalKwh.v + m3 * P.reuse.v * P.reuseKwh.v + m3 * .35;
  for (let i = 0; i < 8760; i++) { const h = (i + (o.tz ?? 4)) % 24, T = w[i].T2m, g = w[i]['G(h)'], wi = hum(24, .55), wo = hum(T, w[i].RH / 100);
    const plug = 1.9 * res[h] / 24, off = 3.0 * com[h] / 24, sens = U * (T - 24) + win * .28 * .25 * g + oa * 1006 * (T - 24), lat = oa * 2.45e6 * Math.max(0, wo - wi) + 45, th = Math.max(0, sens + lat + 65 + (plug + off) * 1000 * .85);
    const cop = 5.2 - .06 * Math.max(0, T - 25), c = th / cop / 1000 + th * .00008; const pd = pop.podMWh * 1000 / POP / .9, l = [c, plug, off, pd * podS[h] / 24, .10 * podS[h] / 24, wkwh / 24]; ['cooling','homes','work','pods','lifts','water'].forEach((k, z) => parts[k] += l[z] / 365); load[i] = l.reduce((x, y) => x + y); }
  const kwhDay = load.reduce((x, y) => x + y) / 365, y = pv.reduce((x, v) => x + v, 0);
  const unmet = (kw, kwh) => { let s = kwh, u = 0; for (let r = 0; r < 2; r++) { u = 0; for (let i = 0; i < 8760; i++) { let n = kw * pv[i] - load[i]; if (n > 0) s = Math.min(kwh, s + n * .94); else { const d = Math.min(s, -n / .96); s -= d; u += -n - d * .96; } } } return u / kwhDay / 365; };
  const opts = []; for (const rel of [1, .999, .97]) { let best = null; for (let kw = kwhDay * 365 / y * 1.02; kw < kwhDay * 365 / y * 3; kw *= 1.04) { let lo = 0, hi = kwhDay * 8; if (unmet(kw, hi) > 1 - rel + 1e-9) continue; for (let z = 0; z < 18; z++) { const m = (lo + hi) / 2; if (unmet(kw, m) > 1 - rel + 1e-9) lo = m; else hi = m; } const cost = kw * 650 + hi * 145; if (!best || cost < best.cost) best = { rel, kw: +kw.toFixed(2), kwh: +hi.toFixed(1), cost: Math.round(cost), over: +(kw * y / kwhDay / 365).toFixed(2) }; } opts.push(best); }
  const f = opts[0], day = Array.from({ length: 24 }, (_, h) => { let s = 0; for (let i = h; i < 8760; i += 24) s += load[i]; return +(s / 365).toFixed(3); });
  return { site, kwhDay: +kwhDay.toFixed(2), parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, +v.toFixed(2)])), pvYield: Math.round(y), opts, cityGWp: +(f.kw * POP / 1e6).toFixed(1), storageGWh: +(f.kwh * POP / 1e6).toFixed(0), solarKm2: { lo: Math.round(f.kw * POP / 1e6 * 10), mid: Math.round(f.kw * POP / 1e6 * 13), hi: Math.round(f.kw * POP / 1e6 * 18) }, roofGWp: +(D.nH * 2 * 1024 * .6 * .22 / D.ppl * POP / 1e6).toFixed(2), desalM3Day: Math.round(desal * POP), waterKwh: +wkwh.toFixed(2), day };
}
const out = (process.argv[2] || 'abudhabi,portsudan,mandvi,gwadar,berbera').split(',').map(s => year(s)); console.table(out.map(({ parts, opts, day, solarKm2, ...r }) => ({ ...r, ...parts, full: `${opts[0].kw}kW ${opts[0].kwh}kWh $${opts[0].cost}`, r97: `${opts[2].kw}kW ${opts[2].kwh}kWh $${opts[2].cost}`, km2: solarKm2.mid })));
fs.writeFileSync(new URL('../data/energy.json', import.meta.url), JSON.stringify(out));

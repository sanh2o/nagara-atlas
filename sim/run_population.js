// One weekday for ten million individual people on the 400 m grid. Every person has a home tile, an age, places to be and times to be there.
import fs from 'fs'; import { P } from '../web/engine/params.js';
const POP = +(process.argv[2] || 10e6), SEED = +(process.argv[3] || 11), PER = Math.round(+(process.env.D || 50000) * .16), NT = Math.round(POP / PER), KM = .4;
let s = SEED >>> 0; const R = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const N = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283185 * R());
// --- shape: the 1,250 tiles nearest a centre 4 km inland, coast on the west
const all = []; for (let i = 0; i < 60; i++) for (let j = -40; j <= 40; j++) all.push([i, j, Math.hypot((i + .5) * KM - 4.4, (j + .5) * KM)]);
all.sort((a, b) => a[2] - b[2]); const T = all.slice(0, NT).map(a => [a[0], a[1]]), W = Math.max(...T.map(t => t[0])) + 1, J0 = Math.min(...T.map(t => t[1])), H = Math.max(...T.map(t => t[1])) - J0 + 1;
const id = new Int32Array(W * H).fill(-1); T.forEach((t, k) => id[(t[1] - J0) * W + t[0]] = k);
const ci = T.map(t => t[0]), cj = T.map(t => t[1] - J0);
// --- jobs: neighbourhood jobs everywhere, 2 x 2 km district centres, a main centre, a works belt on the inland edge
const base = new Float64Array(NT), kind = new Uint8Array(NT); let iMax = Math.max(...ci), jc = -J0;
for (let k = 0; k < NT; k++) { let w = 1; const di = ci[k] % 5 === 2, dj = cj[k] % 5 === 2; if (di && dj) { w += 14; kind[k] = 1; } const d = Math.hypot(ci[k] - 11, cj[k] - jc); if (d < 3.2) { w += 9; kind[k] = 2; } if (ci[k] > iMax - 6) { w += 1.5; if (!kind[k]) kind[k] = 3; } base[k] = w; }
const cum = beta => { const M = new Float32Array(NT * NT); for (let a = 0; a < NT; a++) { let c = 0; for (let b = 0; b < NT; b++) { const d = (Math.abs(ci[a] - ci[b]) + Math.abs(cj[a] - cj[b])) * KM; c += base[b] * Math.exp(-d / beta) * (a === b ? .15 : 1); M[a * NT + b] = c; } for (let b = 0; b < NT; b++) M[a * NT + b] /= c; } return M; };
const Mw = cum(6), Md = cum(2.2), pick = (M, a) => { const r = R(); let lo = a * NT, hi = lo + NT - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (M[m] < r) lo = m + 1; else hi = m; } return lo - a * NT; };
// --- the day
const BLK = 2, BW = Math.ceil(W / BLK), nb = BW * Math.ceil(H / BLK), blk = k => (cj[k] / BLK | 0) * BW + (ci[k] / BLK | 0);
const SHUT = +(process.argv[5] ?? .8), SEATS = 24, FILL = .75, SV = 30, LB = 288; // share of longer trips riding shuttle lines; shuttle seats; average fill at the busiest point; km/h with stops
const pers = new Float32Array(LB * W * H * 4); let shTrips = 0, shKm = 0;
const keys = new Float64Array(Math.ceil(POP * 2.2)); let nk = 0; const state = [0, 1, 2, 3, 4].map(() => new Float64Array(1441)); // home work school out moving, counted minute by minute
const st = { trips: 0, walk: 0, pod: 0, work: 0, school: 0, other: 0, ages: [0, 0, 0, 0, 0] }, hourPod = new Float64Array(24), hourWalk = new Float64Array(24), tt = [], ttW = [], ttJob = [], pdist = []; let distSum = 0;
const mark = (k, a, b) => { a = Math.round(a); b = Math.round(b); if (b <= a) return; const w = Math.floor(a / 1440) * 1440; a -= w; b -= w; state[k][a]++; if (b <= 1440) state[k][b]--; else { state[k][1440]--; state[k][0]++; state[k][Math.min(1440, b - 1440)]--; } }; // stays that cross midnight wrap round: every day is the same day
let person = 0; const samples = [];
function trip(a, b, t, cls) { // returns minutes door to door
  st.trips++; st[cls]++; t = ((t % 1440) + 1440) % 1440; const d = (Math.abs(ci[a] - ci[b]) + Math.abs(cj[a] - cj[b])) * KM;
  if (a === b || (d <= .85 && R() < .75) || (d > .85 && d < 1.7 && R() < .12)) { const m = 2 + ((a === b ? .05 + R() * .3 : d) / P.walk.v) * 60; st.walk++; hourWalk[t / 60 | 0]++; if (person % 50 === 0) ttW.push(m); return m; }
  st.pod++; hourPod[t / 60 | 0]++; distSum += d;
  if (d >= 1.6 && R() < SHUT) { // shuttle: east-west line on one level, one change, north-south line on the other
    shTrips++; shKm += d; let x = ci[a], y = cj[a], c = 0; const x1 = ci[b], y1 = cj[b], per = KM / SV * 60, one = x === x1 || y === y1, bin = () => Math.min(LB - 1, (t + 3 + c * per) / 5 | 0), put = (i, j, k) => { pers[(bin() * W * H + j * W + i) * 4 + k]++; };
    const gx = () => { while (x !== x1) { const q = Math.sign(x1 - x); put(q > 0 ? x : x - 1, y, q > 0 ? 0 : 1); x += q; c++; } }, gy = () => { while (y !== y1) { const q = Math.sign(y1 - y); put(x, q > 0 ? y : y - 1, q > 0 ? 2 : 3); y += q; c++; } };
    if (R() < .5) { gx(); gy(); } else { gy(); gx(); }
    const m = 1.7 + .8 + R() * 1.5 + (one ? 0 : 1 + R() * 1.5) + d / SV * 60 + 2.2; if (person % 50 === 0) { tt.push(m); pdist.push(d); } if (person % 3500 === 0) samples.push([a, b, Math.round(t * 10) / 10, Math.round(m * 10) / 10, 1]); return m; }
  const wait = R() * 2 + .5, m = 1 + .3 + .4 + .8 + wait + d / P.podSpeed.v * 60 + 1 + 2.2;
  keys[nk++] = Math.floor((t + 2.5) % 1440 / 2) * NT * nb + a * nb + blk(b); if (person % 50 === 0) { tt.push(m); pdist.push(d); } if (person % 3500 === 0) samples.push([a, b, Math.round(t * 10) / 10, Math.round(m * 10) / 10]); return m;
}
const disc = () => { const r = R(); return r < .06 ? 420 + R() * 120 : r < .38 ? 570 + R() * 210 : r < .55 ? 780 + R() * 180 : r < .9 ? 960 + R() * 240 : 1200 + R() * 130; };
for (let h = 0; h < NT; h++) for (let k = 0; k < PER; k++, person++) {
  const r = R(), age = r < .06 ? 0 : r < .145 ? 1 : r < .225 ? 2 : r < .86 ? 3 : 4; st.ages[age]++;
  let from = -1, to = -1, tgt = h, cls = null, a0, dur;
  if (age === 0 && R() < .6) { cls = 'school'; a0 = 495 + N() * 25; dur = 480 + N() * 40; }
  else if (age === 1) { cls = 'school'; a0 = 490 + N() * 10; dur = 400 + N() * 35; }
  else if (age === 2) { cls = 'school'; a0 = 480 + N() * 10; dur = 440 + N() * 40; tgt = R() < .4 ? h : near(h); }
  else if (age === 3 && R() < .7 * .76) { cls = 'work'; tgt = R() < .2 ? h : pick(Mw, h); if (R() < .14) { a0 = R() * 1440; dur = 480; } else { a0 = 510 + N() * 52; dur = 515 + N() * 55; } }
  if (cls) { const m = trip(h, tgt, a0 - 15, cls); if (cls === 'work' && person % 20 === 0) ttJob.push(m); from = a0 - 15; mark(4, from, from + m); mark(cls === 'work' ? 1 : 2, from + m, from + m + dur); const m2 = trip(tgt, h, from + m + dur, cls); to = from + m + dur + m2; mark(4, from + m + dur, to); }
  if (R() < (cls ? .62 : 1.15)) { let t = disc(); if (cls && t > from - 40 && t < to + 20) t = to + 20 + R() * 90; const g = R() < .7 ? h : pick(Md, h), m = trip(h, g, t, 'other'), stay = 25 + 75 * -Math.log(1 - R()) * .8, m2 = trip(g, h, t + m + stay, 'other'); mark(4, t, t + m); mark(3, t + m, t + m + stay); mark(4, t + m + stay, t + m + stay + m2); }
}
function near(h) { for (let q = 0; q < 6; q++) { const i = ci[h] + Math.floor(R() * 3) - 1, j = cj[h] + Math.floor(R() * 3) - 1; if (i >= 0 && i < W && j >= 0 && j < H && id[j * W + i] >= 0) return id[j * W + i]; } return h; }
// --- pooling: same origin tile, same 800 m destination block, same 2 minutes, 6 seats
const K = keys.subarray(0, nk).sort(); const NB = 288, load = new Uint32Array(NB * W * H * 4), moving = new Float64Array(NB + 40); let veh = 0, vkm = 0, occ = 0, ramps = 0; const occH = new Float64Array(7);
const add = (i, j, d, b) => { if (i >= 0 && i < W && j >= 0 && j < H) load[(b * W * H + j * W + i) * 4 + d]++; };
for (let a = 0; a < nk;) { let b = a; while (b < nk && K[b] === K[a]) b++; let n = b - a; const key = K[a], db = key % nb, o = Math.floor(key / nb) % NT, tm = Math.floor(key / nb / NT) * 2; a = b;
  while (n > 0) { const g = Math.min(6, n); n -= g; veh++; occH[g]++; occ += g; const x0 = ci[o], y0 = cj[o], x1 = Math.min(W - 1, (db % BW) * BLK + (R() * BLK | 0)), y1 = Math.min(H - 1, (db / BW | 0) * BLK + (R() * BLK | 0));
    const xm = x0 + Math.round((x1 - x0) * R()); let x = x0, y = y0, c = 0; const per = KM / P.podSpeed.v * 60, bin = () => Math.min(NB - 1, (tm + c * per) / 5 | 0);
    const gx = to => { while (x !== to) { const q = Math.sign(to - x); add(q > 0 ? x : x - 1, y, q > 0 ? 0 : 1, bin()); x += q; c++; } }, gy = to => { while (y !== to) { const q = Math.sign(to - y); add(x, q > 0 ? y : y - 1, q > 0 ? 2 : 3, bin()); y += q; c++; } };
    gx(xm); if (y !== y1) ramps += 1; gy(y1); if (x !== x1) ramps += 1; gx(x1); vkm += c * KM + .35; const mins = c * per + 2.5; for (let z = 0; z <= mins / 5; z++) moving[(tm / 5 | 0) + z] += Math.min(1, mins / 5 - z); } }
// shuttles: each line and direction runs enough 24-seat vehicles for its busiest link in each 5 minutes, and never fewer than one every 2 minutes in the day
let shVkm = 0; const direct = load.slice(), PCE = 1.7, shMove = new Float64Array(LB); let shPeakLink = 0;
for (let b = 0; b < LB; b++) { const minV = b >= 66 && b < 276 ? 2.5 : 1, lines = [[0, H], [1, H], [2, W], [3, W]];
  for (const [dir, n] of lines) for (let l = 0; l < n; l++) { const len = dir < 2 ? W : H, at = z => (b * W * H + (dir < 2 ? l * W + z : z * W + l)) * 4 + dir; let any = false; for (let z = 0; z < len; z++) if (pers[at(z)]) any = true; if (!any) continue;
    for (let z = 0; z < len; z++) { let m = 0, live = false; for (let q = Math.max(0, z - 5); q <= Math.min(len - 1, z + 5); q++) m = Math.max(m, pers[at(q)]); const here = pers[at(z)]; if (!m) continue; const v = Math.max(minV, m / (SEATS * FILL)); load[at(z)] += v * PCE; shVkm += v * KM; shMove[b] += v * KM / SV * 12; shPeakLink = Math.max(shPeakLink, here * 12); } } }
const cap5 = 300 / P.podHeadway.v; let peak = 0, pb = 0; for (let b = 0; b < NB; b++) { let t = 0; for (let e = b * W * H * 4; e < (b + 1) * W * H * 4; e++) t += load[e]; if (t > peak) { peak = t; pb = b; } }
const mx = new Uint32Array(W * H * 4); for (let b = 0; b < NB; b++) for (let e = 0; e < W * H * 4; e++) mx[e] = Math.max(mx[e], load[b * W * H * 4 + e]);
let laneKm = 0, two = 0, three = 0, more = 0, segs = 0, vcMax = 0; const ls = []; for (let e = 0; e < mx.length; e++) if (mx[e]) { segs++; const n = Math.max(1, Math.ceil(mx[e] / cap5 / .8)); laneKm += n * KM; ls.push(n); if (n === 2) two++; if (n === 3) three++; if (n > 3) more++; }
const q = (a, p) => { a.sort((x, y) => x - y); return +a[Math.floor(p * (a.length - 1))].toFixed(1); };
const pkMove = Math.max(...moving), byMin = state.map(a => { let c = 0; return Array.from(a.subarray(0, 1440), v => (c += v)); }), hourly = byMin.map(a => Array.from({ length: 96 }, (_, i) => a.slice(i * 15, i * 15 + 15).reduce((x, y) => x + y, 0) / 15)); for (let i = 0; i < 96; i++) hourly[0][i] = POP - hourly[1][i] - hourly[2][i] - hourly[3][i] - hourly[4][i];
const tpk = byMin[4].reduce((m, v, i) => v > byMin[4][m] ? i : m, 0);
const snap = b => Array.from({ length: W * H }, (_, c) => load[(b * W * H + c) * 4] + load[(b * W * H + c) * 4 + 1] + load[(b * W * H + c) * 4 + 2] + load[(b * W * H + c) * 4 + 3]);
const out = { pop: POP, tiles: NT, W, H, seed: SEED, areaKm2: NT * KM * KM, tripsPP: +(st.trips / POP).toFixed(2), walkShare: +(st.walk / st.trips).toFixed(3), podTrips: st.pod, podDist: +(distSum / st.pod).toFixed(2), podTime: { p25: q(tt, .25), p50: q(tt, .5), p75: q(tt, .75), p95: q(tt, .95), max: q(tt, 1) }, density: PER / .16, jobTime: { p25: q(ttJob, .25), p50: q(ttJob, .5), p75: q(ttJob, .75), p95: q(ttJob, .95) }, walkTime: { p50: q(ttW, .5), p95: q(ttW, .95) },
  vehTrips: veh, meanLoad: +(occ / veh).toFixed(2), loadHist: Array.from(occH).slice(1).map(v => +(v / veh).toFixed(3)), vkm: Math.round(vkm), pkm: Math.round(distSum), peakMoving: Math.round(pkMove), fleet: Math.round((pkMove + Math.max(...shMove)) * 1.35), per1000: +((pkMove + Math.max(...shMove)) * 1.35 / POP * 1000).toFixed(1), shuttle: { share: SHUT, seats: SEATS, trips: shTrips, pkm: Math.round(shKm), vkm: Math.round(shVkm), load: +(shKm / shVkm).toFixed(1), moving: Math.round(Math.max(...shMove)), peakLink: Math.round(shPeakLink) }, peakAt: `${pb / 12 | 0}:${String(pb % 12 * 5).padStart(2, '0')}`,
  travelPeak: { people: byMin[4][tpk], at: `${tpk / 60 | 0}:${String(tpk % 60).padStart(2, '0')}` },
  lanes: { segments: segs, laneKm: Math.round(laneKm), one: segs - two - three - more, two, three, more, max: Math.max(...ls), capPerLane: Math.round(3600 / P.podHeadway.v) }, podMWh: Math.round((vkm * P.podKwhKm.v + shVkm * .55) / 1000), hourPod: Array.from(hourPod, Math.round), hourWalk: Array.from(hourWalk, Math.round), purpose: { work: st.work, school: st.school, other: st.other } };
console.log(JSON.stringify(out, null, 1).replace(/\n\s+(?=[-\d\]])/g, ' ')); 
if (process.argv[4] && process.argv[4] !== 'main') fs.writeFileSync(new URL('../data/pop_' + process.argv[4] + '.json', import.meta.url), JSON.stringify(out)); else { fs.writeFileSync(new URL('../data/population.json', import.meta.url), JSON.stringify(out)); fs.writeFileSync(new URL('../data/city_grid.json', import.meta.url), JSON.stringify({ W, H, J0, i: ci, j: cj, kind: Array.from(kind), state: hourly.map(a => a.map(v => Math.round(v / 1000))), lanes: Array.from(mx, v => Math.max(v ? 1 : 0, Math.ceil(v / cap5 / .8))), snaps: [36, 60, 100, 156, 216, 252].map(b => ({ h: b / 12, v: snap(b) })), samples })); }

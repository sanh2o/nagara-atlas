import { LiftBank, dayOfCalls } from '../web/engine/lifts.js'; import fs from 'fs';
const q = (a, p) => { a = [...a].sort((x, y) => x - y); return a.length ? a[Math.floor(p * (a.length - 1))] : 0; };
const perFloor = 1024 / 35; // people on one 64 x 16 m slab floor
const out = [];
for (const [homes, speed] of [[8, 1.75], [18, 2.5], [28, 4], [48, 6]]) for (let lifts = 2; lifts <= 10; lifts++) {
  const people = Math.round(homes * perFloor), b = new LiftBank({ floors: homes + 1, lifts, speed, seed: 7 * lifts + homes }), f = dayOfCalls(b, { people, homesN: homes });
  let pk = []; for (let t = 0; t < 86400; t++) { f(); b.step(1); if (t === 25200) pk = b.waits.length; if (t === 32400) pk = b.waits.slice(pk); }
  const left = b.L.reduce((a, e) => a + e.wait.length, 0);
  const r = { storeys: homes + 2, people, lifts, trips: b.waits.length, left, wait: +(b.waits.reduce((a, x) => a + x, 0) / b.waits.length).toFixed(1), p95: +q(b.waits, .95).toFixed(0), peakWait: +(pk.reduce((a, x) => a + x, 0) / pk.length).toFixed(1), peakP95: q(pk, .95), ride: +(b.rides.reduce((a, x) => a + x, 0) / b.rides.length).toFixed(1), perLift: Math.round(people / lifts), kmDay: +(b.km * 3.2 / 1000).toFixed(1) };
  out.push(r); if (r.peakP95 <= 60 && lifts >= 3) break;
}
console.table(out); fs.writeFileSync(new URL('../data/lifts.json', import.meta.url), JSON.stringify(out));

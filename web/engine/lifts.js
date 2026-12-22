// Lift group simulator with destination dispatch: each caller is given one lift at the moment of the call. 1 s steps.
// The same class drives the batch study and the building on screen.
export class LiftBank {
  constructor({ floors, lifts, cap = 13, speed = 1.75, storey = 3.2, podLevels = 2, seed = 1 }) {
    // stops: 0 = lower pod level, 1 = upper pod level, 2 = street, then podium floors and homes
    this.n = floors + podLevels + 1; this.cap = cap; this.v = speed / storey; this.t = 0; this.seed = seed;
    this.L = Array.from({ length: lifts }, (_, i) => ({ y: i % 2 ? 2 : Math.floor(this.n / 2), dir: 0, load: [], wait: [], hold: 0 }));
    this.waits = []; this.rides = []; this.km = 0; this.max = 0;
  }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  eta(e, p) { // seconds until lift e could open its doors for p, following its sweep
    const go = Math.sign(p.b - p.a), { y, dir } = e, stops = new Set(e.load.map(x => x.b)); e.wait.forEach(x => { stops.add(x.a); stops.add(x.b); });
    let hi = Math.max(p.a, y), lo = Math.min(p.a, y); stops.forEach(s => { hi = Math.max(hi, s); lo = Math.min(lo, s); });
    let d; if (!dir) d = Math.abs(p.a - y); else if (dir > 0) d = p.a >= y && go > 0 ? p.a - y : go < 0 ? (hi - y) + (hi - p.a) : (hi - y) + (hi - lo) + (p.a - lo);
    else d = p.a <= y && go < 0 ? y - p.a : go > 0 ? (y - lo) + (p.a - lo) : (y - lo) + (hi - lo) + (hi - p.a);
    return d / this.v + stops.size * 7 * Math.min(1, d / this.n) + (e.load.length + e.wait.length) * 1.5 + e.hold;
  }
  call(a, b) { if (a === b) return; const p = { a, b, t: this.t }; let best = this.L[0], c = 1e9; for (const e of this.L) { const k = this.eta(e, p); if (k < c) { c = k; best = e; } } best.wait.push(p); p.lift = best; }
  ahead(e, y) { const f = s => (s - y) * e.dir > 1e-6; return e.load.some(p => f(p.b)) || e.wait.some(p => f(p.a)); }
  step(dt = 1) {
    this.t += dt;
    for (const e of this.L) {
      if (e.hold > 0) { e.hold -= dt; continue; }
      const f = Math.round(e.y), at = Math.abs(e.y - f) < 1e-6;
      if (at) {
        let k = 0; e.load = e.load.filter(p => p.b !== f || (this.rides.push(this.t - p.t0), k++, false));
        if (e.dir && !this.ahead(e, f) && !e.wait.some(p => p.a === f && Math.sign(p.b - p.a) === e.dir)) { e.dir = -e.dir; if (!this.ahead(e, f) && !e.wait.some(p => p.a === f && Math.sign(p.b - p.a) === e.dir)) e.dir = 0; }
        if (!e.dir && e.wait.length) { let n = e.wait[0]; for (const p of e.wait) if (Math.abs(p.a - f) < Math.abs(n.a - f)) n = p; e.dir = Math.sign(n.a - f) || Math.sign(n.b - n.a); }
        e.wait = e.wait.filter(p => { if (p.a !== f || Math.sign(p.b - p.a) !== e.dir || e.load.length >= this.cap) return true; this.waits.push(this.t - p.t); p.t0 = this.t; e.load.push(p); k++; return false; });
        if (k) { e.hold = 8 + .9 * k; this.max = Math.max(this.max, e.load.length); continue; }
      }
      if (e.dir) { const nx = e.dir > 0 ? Math.floor(e.y + 1e-6) + 1 : Math.ceil(e.y - 1e-6) - 1, a = Math.min(this.v * dt, Math.abs(nx - e.y)); let y = e.y + e.dir * a, left = this.v * dt - a;
        while (left > 1e-6 && !e.load.some(p => p.b === Math.round(y)) && !e.wait.some(p => p.a === Math.round(y)) && this.ahead(e, y)) { const s = Math.min(1, left); y += e.dir * s; left -= s; }
        if (Math.abs(y - Math.round(y)) < 1e-6) y = Math.round(y); this.km += Math.abs(y - e.y); e.y = Math.max(0, Math.min(this.n - 1, y)); }
    }
  }
}
// Share of the day's lift trips by hour (homes): arrivals and departures, assumed diurnal shape.
export const OUT = [.3,.2,.1,.1,.3,1.2,4.5,11,12,6,4.5,4.5,5,4.5,4,4.5,5.5,7,7,5.5,4,2.8,1.5,.7], IN = [1,.5,.3,.2,.2,.3,.8,1.8,3,3,3.2,4.2,5.5,5,4.8,6,8,11,12,10,7.5,5.5,3.5,2];
export function dayOfCalls(bank, { people, perDay = 3.2, homes0 = 4, homesN, podShare = .4 }) { // returns function(t) issuing calls
  const so = OUT.reduce((a, b) => a + b), si = IN.reduce((a, b) => a + b);
  return () => { const h = Math.floor(bank.t / 3600) % 24, lo = people * perDay / 2 * OUT[h] / so / 3600, li = people * perDay / 2 * IN[h] / si / 3600;
    const fl = () => homes0 + Math.floor(bank.rnd() * homesN), base = () => bank.rnd() < podShare ? (bank.rnd() < .5 ? 0 : 1) : bank.rnd() < .25 ? 3 : 2;
    if (bank.rnd() < lo) bank.call(fl(), base()); if (bank.rnd() < li) bank.call(base(), fl()); };
}

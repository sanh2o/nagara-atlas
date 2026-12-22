// Every number the design rests on. tag: M measured, E estimated from literature, A assumed by this project.
const p = (v, lo, hi, unit, tag, note) => ({ v, lo, hi, unit, tag, note });
export const P = {
  pop: p(10e6, 1e6, 20e6, 'people', 'A', 'Owner brief'),
  density: p(50000, 10000, 120000, 'people/km2 of city land', 'A', 'Owner brief; includes streets, gardens, schools; excludes solar field and airport'),
  homeNet: p(28, 18.6, 45, 'm2 per person inside the flat', 'A', 'Brief sets a floor of 200 sq ft = 18.6 m2; 28 is the design median'),
  homeEff: p(.80, .75, .85, 'net / gross', 'E', 'Corridors, cores, walls'),
  workGfa: p(7.2, 5, 10, 'm2 per resident', 'A', '0.45 workers per resident x 16 m2 each, all workplaces except shops, schools, health'),
  shopGfa: p(2.4, 1.5, 3.5, 'm2 per resident', 'A', 'Shops, food, services'),
  eduGfa: p(2.0, 1.4, 2.6, 'm2 per resident', 'A', '0.22 pupils per resident x about 9 m2'),
  healthGfa: p(1.0, .5, 1.6, 'm2 per resident', 'A', '3 beds per 1,000 x 130 m2 plus clinics'),
  civicGfa: p(1.8, 1, 3, 'm2 per resident', 'A', 'Sport, worship, culture, community rooms'),
  makeGfa: p(1.8, 1, 3, 'm2 per resident', 'A', 'Workshops, depots, light industry inside the city'),
  storey: p(3.2, 3, 3.5, 'm floor to floor', 'A', 'Homes'), podStorey: p(4.5, 4, 5, 'm', 'A', 'Podium floors'),
  walk: p(4.8, 4, 5.4, 'km/h', 'E', 'Ordinary adult walking speed'),
  podHeadway: p(1.5, 1, 2.2, 's', 'A', 'About the gap attentive human drivers keep; not a platooning claim'),
  podSpeed: p(45, 35, 60, 'km/h', 'A', 'Trunk lanes, no crossings'), podSeats: p(6, 4, 8, 'seats', 'A', ''),
  podKwhKm: p(.16, .12, .22, 'kWh/km', 'E', 'Small electric van class'),
  waterUse: p(140, 100, 200, 'L/person/day', 'A', 'Efficient fittings; Singapore households use about 141'),
  waterOther: p(50, 30, 80, 'L/person/day', 'A', 'Workplaces, shops, leaks'),
  reuse: p(.60, .4, .8, 'share recovered', 'A', 'Reclaimed for cooling, flushing and planting'),
  desalKwh: p(3.3, 2.7, 4, 'kWh/m3', 'E', 'Modern seawater reverse osmosis including pumping'),
  reuseKwh: p(1.0, .7, 1.4, 'kWh/m3', 'E', 'Advanced treatment'),
};
// The 400 x 400 m neighbourhood: 5 x 5 cells on an 80 m pitch. H homes over podium, G greenway, S school, C civic square.
export const TILE = 400, CELL = 80, BLOCK = 64;
export const PLAN = ['HHHHH', 'HHSHH', 'GGGGG', 'HHCHH', 'HHHHH'];
export const SLAB = { len: 64, dep: 16, off: [4, 44] }; // two slabs per block, long side facing north and south
export function tilePlan() { const out = []; PLAN.forEach((r, j) => [...r].forEach((k, i) => out.push({ i, j, k, x: i * CELL + 8, z: j * CELL + 8 }))); return out; }
export function design(o = {}) {
  const g = k => o[k] ?? P[k].v, D = g('density'), pop = g('pop');
  const homeGross = g('homeNet') / g('homeEff'), other = g('workGfa') + g('shopGfa') + g('eduGfa') + g('healthGfa') + g('civicGfa') + g('makeGfa');
  const cells = tilePlan(), nH = cells.filter(c => c.k === 'H').length, tileKm2 = TILE * TILE / 1e6, ppl = D * tileKm2;
  const slabFloor = nH * 2 * SLAB.len * SLAB.dep, podFloor = nH * BLOCK * BLOCK;
  const homeFloors = ppl * homeGross / slabFloor, podFloors = ppl * other / podFloor;
  const green = TILE * CELL * .95, deck = nH * (BLOCK * BLOCK - 2 * SLAB.len * SLAB.dep);
  return { D, pop, ppl, areaKm2: pop / D, tiles: pop / ppl, homeGross, other, gfa: homeGross + other, far: D * (homeGross + other) / 1e6,
    homeFloors, podFloors, storeys: Math.ceil(podFloors) + Math.ceil(homeFloors - .15), greenPP: green / ppl, deckPP: deck / ppl, openPP: (green + deck) / ppl,
    laneShare: (TILE * TILE - 25 * BLOCK * BLOCK) / (TILE * TILE), coverage: podFloor / (TILE * TILE), nH };
}
// Boxes of one neighbourhood: {x,z,w,d,y0,y1,type}. floors = homes storeys above the podium.
export const STEPS = [[0, 0, 0], [3, 0, -2], [-3, 1, 1], [3, -2, 0], [-3, 0, 2], [3, 1, -3], [0, -2, 2], [0, 3, -3]]; // floors above or below the mean for parts 16, 24 and 24 m long; each row keeps the floor area exactly (2a + 3b + 3c = 0)
export function stepped(k) { const s = STEPS[k % STEPS.length], m = (s[0] * 16 + s[1] * 24 + s[2] * 24) / 64; return [[0, 16, s[0]], [16, 24, s[1]], [40, 24, s[2]]].map(a => a.concat(m)); }
export function tileBoxes(floors = 8, podLv = 2, hub = false, vary = null) {
  const b = [], y1 = podLv * P.podStorey.v, st = P.storey.v;
  for (const c of tilePlan()) {
    if (c.k === 'H') { b.push({ x: c.x, z: c.z, w: BLOCK, d: BLOCK, y0: 0, y1, type: 'pod', c });
      for (const o of SLAB.off) { const k = vary ? vary(c, o) : 0; if (k > 0) { const flip = k % 2; stepped(k).forEach(([a, w, dh]) => b.push({ x: c.x + (flip ? 64 - a - w : a), z: c.z + o, w, d: SLAB.dep, y0: y1, y1: y1 + (floors + dh) * st, type: 'home', c, slab: o })); } else b.push({ x: c.x, z: c.z + o, w: SLAB.len, d: SLAB.dep, y0: y1, y1: y1 + floors * st, type: 'home', c, slab: o }); } }
    if (c.k === 'S') b.push({ x: c.x, z: c.z, w: BLOCK, d: 24, y0: 0, y1: 14, type: 'school', c });
    if (c.k === 'C') { b.push({ x: c.x, z: c.z + 40, w: BLOCK, d: 24, y0: 0, y1: 12, type: 'civic', c });
      if (hub) { b.push({ x: c.x + 2, z: c.z + 42, w: 26, d: 20, y0: 12, y1: 160, type: 'tower', c }); b.push({ x: c.x + 36, z: c.z + 42, w: 26, d: 20, y0: 12, y1: 118, type: 'tower', c }); } }
  }
  return b;
}

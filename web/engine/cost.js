// Lifetime cost per resident, present value over 50 years at 4% a year. Same rules for both cities. All prices ASSUMED ranges [low, mid, high], USD of 2026.
const A50 = (1 - 1.04 ** -50) / .04; // 21.5 years' worth of a yearly cost
const renew = life => { let s = 0; for (let t = 0; t < 50; t += life) s += 1.04 ** -t; return s; };
export const PRICES = {
  rich: { name: 'High-income prices', towerM2: [1900, 2500, 3300], houseM2: [1300, 1700, 2200], shopM2: [1700, 2200, 2900], deckM2: [700, 1000, 1500], net: [2500, 4000, 6000], netSprawl: [9000, 14000, 21000], car: [6500, 8700, 11577], cars: .80, pod: 60000, upkeep: .012, elec: .14, wage: 32, kwhSprawl: [24, 30, 38], sprawlM2: 65, sprawlOther: 30 },
  poor: { name: 'Lower-income prices', towerM2: [380, 520, 720], houseM2: [260, 360, 500], shopM2: [380, 500, 700], deckM2: [180, 270, 420], net: [700, 1200, 2000], netSprawl: [2200, 3800, 6500], car: [1500, 2200, 3200], cars: .35, pod: 25000, upkeep: .012, elec: .10, wage: 2.5, kwhSprawl: [7, 10, 14], sprawlM2: 35, sprawlOther: 14 },
};
// o: { set, sameSpace, time, commuteDense, commuteSprawl, solar, homeGross, other, density }
export function lifetime(o, pick = r => r[1]) {
  const p = PRICES[o.set], g = pick, land = 1e6 / o.density, deck = land * 1.1, H = o.homeGross, O = o.other, tower = g(p.towerM2), shop = g(p.shopM2);
  const sH = o.sameSpace ? H * .9 : p.sprawlM2, sO = o.sameSpace ? O : p.sprawlOther, house = g(p.houseM2), car = g(p.car);
  const hours = m => o.time ? m * 2 / 60 * 230 * .45 * p.wage * .5 * A50 : 0; // 230 days, .45 workers per resident, time at half the wage
  const dense = { 'Homes': H * tower, 'Shops, schools, work': O * shop, 'Pod and utility levels': deck * g(p.deckM2), 'Pipes, wires, cooling': g(p.net) + 1100,
    'Moving around': .0083 * p.pod * 1.15 * renew(8) + 5 * 365 * .06 * A50 * (o.set === 'rich' ? 1 : .5), 'Energy and water': o.solar * .75 * renew(25) + o.solar * .25 * renew(15) + 260 * renew(20), 'Upkeep': (H * tower + O * shop + deck * g(p.deckM2)) * p.upkeep * A50, 'Travel time to work': hours(o.commuteDense) };
  const sprawl = { 'Homes': sH * house, 'Shops, schools, work': sO * shop * .8, 'Pod and utility levels': 0, 'Pipes, wires, cooling': g(p.netSprawl), 'Moving around': p.cars * car * A50, 'Energy and water': g(p.kwhSprawl) * 365 * p.elec * A50,
    'Upkeep': (sH * house + sO * shop * .8 + g(p.netSprawl)) * p.upkeep * A50, 'Travel time to work': hours(o.commuteSprawl) };
  const sum = x => Object.values(x).reduce((a, b) => a + b, 0); return { dense, sprawl, D: sum(dense), S: sum(sprawl) };
}
export function odds(o, n = 3000) { let s = 5, w = 0; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, d = []; // triangular draws, every price independent
  const tri = r => { const [a, m, b] = r, u = R(), c = (m - a) / (b - a); return u < c ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); };
  for (let i = 0; i < n; i++) { const r = lifetime(o, tri); if (r.D < r.S) w++; d.push(r.D / r.S); } d.sort((a, b) => a - b); return { win: w / n, lo: d[n * .05 | 0], mid: d[n >> 1], hi: d[n * .95 | 0] }; }

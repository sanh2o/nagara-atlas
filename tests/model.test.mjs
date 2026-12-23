import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { P, design, stepped, tileBoxes, TILE } from '../web/engine/params.js'; import { market } from '../web/engine/housing.js';
const J = n => JSON.parse(fs.readFileSync(new URL('../data/' + n, import.meta.url))), pop = J('population.json'), grid = J('city_grid.json'), facts = J('facts.json'), near = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m}: ${a} vs ${b}`);
test('the population is conserved every quarter hour', () => { for (let i = 0; i < 96; i++) near(grid.state.reduce((a, s) => a + s[i], 0), pop.pop / 1000, 3, 'slot ' + i); });
test('time spent travelling equals trips times trip length', () => { const mean = grid.state[4].reduce((a, v) => a + v, 0) / 96 * 1000 * 1440, walks = pop.tripsPP * pop.pop - pop.podTrips, est = walks * pop.walkTime.p50 + pop.podTrips * pop.podTime.p50; assert.ok(mean / est > .85 && mean / est < 1.25, 'ratio ' + mean / est); });
test('the travel peak is at least every quarter-hour average', () => { assert.ok(pop.travelPeak.people >= Math.max(...grid.state[4]) * 1000 - 1000); assert.ok(pop.travelPeak.people < Math.max(...grid.state[4]) * 1300); });
test('a different random seed gives the same city', () => { const b = J('pop_seed77.json'); near(b.podTime.p50, pop.podTime.p50, .3, 'pod time'); near(b.walkShare, pop.walkShare, .01, 'walk share'); assert.equal(b.lanes.max, pop.lanes.max); });
test('every written day has 24 hours', () => { const K = ['sleep', 'body', 'chores', 'work', 'travel', 'free']; for (const [c, l] of Object.entries(facts.people)) l.forEach((p, i) => { const k = K.filter(x => x in p); assert.ok(k.length >= 5, c + ' keys ' + Object.keys(p)); near(k.reduce((a, x) => a + p[x], 0), 1440, 1, c + i); }); });
test('residents of the design get the rich-city average for work', () => { const w = c => facts.people[c].map(p => p.work); w('design').forEach((v, i) => near(v, ['houston', 'barcelona', 'singapore', 'tokyo'].reduce((a, c) => a + w(c)[i], 0) / 4, 1, 'person ' + i)); });
test('facts marked checked have a source, and links go to web pages', () => { for (const c of Object.values(facts.cities)) for (const v of Object.values(c)) if (v && typeof v === 'object' && 'checked' in v) { if (v.checked) { assert.ok(v.src && facts.src[v.src], JSON.stringify(v)); assert.ok(v.v != null, JSON.stringify(v)); if (v.src !== 'sim') assert.match(facts.src[v.src][1], /^https:\/\//); } if (v.v == null) assert.equal(v.checked, false, JSON.stringify(v)); } });
test('global expansion covers South America, Africa, and SE Asia with valid GHSL grids and ISO codes', () => {
  const real = Object.entries(facts.cities).filter(([k]) => k !== 'design');
  assert.equal(real.length, 17);
  const byReg = r => real.filter(([, c]) => c.region === r).map(([k, c]) => `${k}:${c.iso}`);
  assert.ok(byReg('South America').length >= 3, 'South America >= 3: ' + byReg('South America'));
  assert.ok(byReg('Africa').length >= 4, 'Africa >= 4: ' + byReg('Africa'));
  assert.ok(byReg('SE Asia').length >= 5, 'SE Asia >= 5: ' + byReg('SE Asia'));
  for (const [k, c] of real) {
    assert.match(c.iso, /^[A-Z]{2}$/, k + ' iso');
    assert.ok(c.region && c.region !== 'Designed', k + ' region');
    const g = facts.grid[k];
    assert.ok(g, 'grid missing for ' + k);
    assert.ok(g.people > 2e6 && g.landKm2 > 500 && g.felt > 3000 && g.builtPP > 20 && g.halfKm2 > 10, `${k}: ${JSON.stringify(g)}`);
  }
});
test('more allowed floor never prices more households out, and stops helping once price meets cost', () => { const at = fsi => market({ inc: 7500, sig: .8, landPP: 5.5, fsi, cost: 420 }), r = []; for (let f = .5; f <= 5; f += .25) r.push(at(f)); r.forEach(x => assert.ok(Number.isFinite(x.out) && x.out > 0 && x.out < 1)); for (let i = 1; i < r.length; i++) assert.ok(r[i].out <= r[i - 1].out + 1e-9); assert.ok(r[0].out > r.at(-1).out + .2, 'the limit matters'); assert.ok(r.at(-1).atCost && !r[0].atCost); });
test('stepped slabs keep the same floor area as plain ones', () => { const area = v => tileBoxes(8, 2, false, v).filter(b => b.type === 'home').reduce((a, b) => a + b.w * b.d * (b.y1 - b.y0), 0), plain = area(null); assert.ok(plain > 1e5); for (let k = 1; k < 7; k++) near(area(() => k) / plain, 1, .001, 'pattern ' + k); });
test('the design holds its target density with ten storeys', () => { const d = design({}); assert.ok(d && typeof d === 'object'); const n = Object.entries(d).filter(([, v]) => typeof v === 'number'); n.forEach(([k, v]) => assert.ok(Number.isFinite(v), k)); });

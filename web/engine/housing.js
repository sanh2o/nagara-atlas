// Why informal housing appears: a one-city floor-space market. Lognormal incomes, a fixed amount of land, a legal floor limit.
const Phi = x => { const t = 1 / (1 + .2316419 * Math.abs(x)), d = .3989423 * Math.exp(-x * x / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
// inc: median household income USD/yr; sig: log-sd; landPP: buildable home land m2/person; fsi; cost: build cost USD/m2; share: income to housing; hmin: smallest legal home m2; hh: people per home; cap: annual cost of owning capital
export function market({ inc, sig, landPP, fsi, cost, share = .3, hmin = 25, hh = 4, cap = .09, margin = 1.35 }) {
  const supply = landPP * fsi * hh, floor = cost * margin * cap; // m2 per household the law allows; rent per m2 a builder needs
  const dem = p => { const y0 = p * hmin / share, z = (Math.log(y0 / inc)) / sig; return { out: Phi(z), q: share * inc * Math.exp(sig * sig / 2) * (1 - Phi(z - sig)) / p }; };
  let lo = floor * .2, hi = floor * 200; for (let k = 0; k < 60; k++) { const m = Math.sqrt(lo * hi); if (dem(m).q > supply) lo = m; else hi = m; }
  const p = Math.max(hi, floor), d = dem(p), pf = dem(floor);
  return { rent: p, price: p / cap, atCost: p <= floor * 1.001, out: d.out, floorOut: pf.out, size: d.q / Math.max(1e-9, 1 - d.out), landShare: 1 - floor / p };
}

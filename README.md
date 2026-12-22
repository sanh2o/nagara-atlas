# NagaraAtlas — Nine Cities at One Scale

An interactive urban-planning atlas comparing **eight real cities** (*Houston, Barcelona, Singapore, Tokyo, Shenzhen, Mumbai, Manila, Lagos*) on one shared 48 km scale alongside a ninth city **designed for 10 million people** in a hot, humid desert.

- **Live Atlas (GitHub Pages):** https://sanh2o.github.io/nagara-atlas/

## Chapters

1. **One frame** — eight real cities at one 48 km scale
2. **A day** — synthetic daily movement and activity profiles
3. **The slum question** — informal-settlement floor-area comparisons
4. **The design** — a mass-buildable dense car-free city for 10 million people
5. **Does it work?** — daylight, streets, energy, water, and pod/shuttle flow checks
6. **What it costs** — 50-year lifecycle cost comparison against car-based sprawl
7. **Limits** — explicit assumptions, unverified inputs, and sensitivity notes

## Headline Results

- `50,000 people/km²` requires ~10 storeys, not 50; above ~12 residential floors, lower flats go dark.
- Private pods alone need 6 lanes each way on the busiest stretch; putting 80% of longer trips on 24-seat shuttles cuts that to 3.
- The solar field (`354 km²`) is larger than the city itself (`200 km²`).
- Over 50 years, the design costs roughly half as much as car-based sprawl at rich-country prices, and about the same at lower-income-country prices.

## Assumptions & Limitations

- Illustrative planning model (`v0.1`): daily activity profiles and construction/operating prices are assumptions, not time-use surveys or tender bids.
- Several city facts flagged `checked=False` in `scripts/make_facts.py` (most notably Manila's commute figure) were drawn from search extracts and remain provisional pending primary-source verification.
- Street-level heat stress, lower-level flooding, and full distance routing for hospitals/schools/shops are not yet modelled from the geometric plan.

## Local Checks

```bash
node --test
```

All 18 tests verify model invariants (`2a + 3b + 3c = 0` skyline conservation, lift sizing, per-minute traveller counts, and web bundle consistency).

## Attributions & Licenses

- **Code & model:** MIT License
- **Fonts:** Inter & Newsreader (SIL Open Font License — see `web/fonts.OFL.txt`)
- **3D rendering:** Three.js (`web/three.LICENSE.txt`)
- **Population grids:** GHSL / open urban reference data (see `scripts/fetch_ghsl.py`)

# NagaraAtlas — Seventeen Cities at One Scale

An interactive urban-planning atlas comparing **seventeen real cities across six regions** (*Houston, Barcelona, Singapore, Tokyo, Shenzhen, Mumbai, Manila, Lagos, São Paulo, Bogotá, Buenos Aires, Cairo, Nairobi, Johannesburg, Jakarta, Bangkok, Ho Chi Minh City*) on one shared 48 km scale alongside a designed city for **10 million people** in a hot, humid desert.

- **Live Atlas (GitHub Pages):** https://sanh2o.github.io/nagara-atlas/

## Chapters

1. **One frame** — seventeen real cities and the design (18 on a 6×3 table) at one 48 km scale
2. **A day** — synthetic daily movement and activity profiles, filterable by region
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

- Illustrative planning model (`v0.2`): daily activity profiles and construction/operating prices are assumptions, not time-use surveys or tender bids.
- Metrics without a verified city-level figure are left empty (`None` / `checked=False`) rather than guessed; see `scripts/make_facts.py` for full per-city sourcing and provisional notes.
- Street-level heat stress, lower-level flooding, and full distance routing for hospitals/schools/shops are not yet modelled from the geometric plan.

## Local Checks

```bash
node --test
```

All 20 tests verify model invariants (`2a + 3b + 3c = 0` skyline conservation, lift sizing, per-minute traveller counts, 17-city GHSL grid unpacking, ISO place codes, and web bundle consistency).

## Attributions & Licenses

- **Code & model:** MIT License
- **Fonts:** Inter & Newsreader (SIL Open Font License — see `web/fonts.OFL.txt`)
- **3D rendering:** Three.js (`web/three.LICENSE.txt`)
- **Population grids:** EU JRC GHSL R2023A / R2022A 100 m Mollweide grids (see `scripts/fetch_ghsl.py` and `scripts/build_grids.py`)
- **Electricity & PM2.5:** Our World in Data (2024–2025 CSVs)

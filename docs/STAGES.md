# STAGES (auto-resume reads this)
Goal: standalone dashboard comparing 8 real cities with a designed 10-million-person desert city. Owner brief: `docs/BRIEF.md`.
- [x] 0 Scaffold, hourly auto-resume in the Claude session
- [x] 1 Engine: `web/engine/` (geometry, lifts, housing), `sim/` (population, energy, lifts, daylight) -> `data/*.json`
- [x] 2 Data: GHSL grids (`scripts/fetch_ghsl.py`, `scripts/build_grids.py`), `data/facts.json` with sources
- [x] 3 Dashboard `web/` (one frame, days, slum question, design city in 3D, tests, cost, limits)
- [x] 4 Tests `tests/`, headless check at desktop and phone size
- [ ] 5 Files, Meta registry, FrontDoor owner tile, HANDOFF: done. Left: restart `frontdoor-tailnet.service` (needs the owner's yes), then open `/nagara-atlas/` and check it
- [ ] 6 Later: replace facts marked `checked: false`, calibrate day profiles to survey microdata, Short/film once finished

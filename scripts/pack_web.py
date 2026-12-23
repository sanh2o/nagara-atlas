"""Bundle the measured grids and all results into web/data/."""
import gzip, json, pathlib, struct
R = pathlib.Path(__file__).resolve().parents[1]; B = pathlib.Path.home()/"nagaradata/build"; O = R/"web/data"; O.mkdir(exist_ok=True)
order = [
    "houston", "barcelona", "singapore", "tokyo", "shenzhen", "mumbai", "manila", "lagos",
    "saopaulo", "bogota", "buenosaires",
    "cairo", "nairobi", "johannesburg",
    "jakarta", "bangkok", "hochiminh",
]
(O/"grids.bin.gz").write_bytes(gzip.compress(b"".join((B/f"{c}.bin").read_bytes() for c in order), 9))
j = lambda n: json.loads((R/"data"/n).read_text())
d = dict(order=order, facts=j("facts.json"), pop=j("population.json"), sweep=[j(f"pop_d{x}.json") for x in (25000,75000,100000)], none=j("pop_s0.json"), half=j("pop_s50.json"), seed77=j("pop_seed77.json"), energy=j("energy.json"), lifts=j("lifts.json"), daylight=j("daylight.json"), varied=j("daylight_varied.json"), grid=j("city_grid.json"))
d["sweep"].insert(1, d["pop"]); (O/"results.json").write_text(json.dumps(d, separators=(",", ":"), ensure_ascii=False))
for f in O.iterdir(): print(f.name, round(f.stat().st_size/1e3), "kB")

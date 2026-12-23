"""Cut the same 48 km square from each city (GHSL R2023A, 100 m), on an equal-area local grid at 200 m. One process per city."""
import json, math, sys, pathlib, numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from fetch_ghsl import CITIES, P, COGS, RAW, tiles, moll
OUT = pathlib.Path.home()/"nagaradata/build"; N, S = 240, 200
def build(city):
    la, lo = CITIES[city]; rc = [t for t, c in tiles().items() if city in c][0]; X, Y = moll(la, lo)
    crs = f"+proj=laea +lat_0={la} +lon_0={lo} +datum=WGS84 +units=m"; tr = from_origin(-N*S/2, N*S/2, S, S); g = {}
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif"):
        for k, (d, f) in P.items():
            z = RAW/f"{f}_V1_0_{rc}.zip"
            src = f"zip://{z}!{f}_V1_0_{rc}.tif" if z.exists() else COGS[k]
            with rasterio.open(src) as r:
                w = from_bounds(X-60000, Y-40000, X+60000, Y+40000, r.transform).round_offsets().round_lengths().intersection(rasterio.windows.Window(0, 0, r.width, r.height)); a = r.read(1, window=w).astype("f8"); nd = r.nodata
                a[(a == nd) | (a < 0)] = 0; a[a > 6e7] = 0; o = np.zeros((N, N))
                reproject(a, o, src_transform=r.window_transform(w), src_crs=r.crs, dst_transform=tr, dst_crs=crs, resampling=Resampling.average, init_dest_nodata=False); g[k] = np.nan_to_num(o)
    pop = g["pop"]*4; vol = g["vol"]*4; nres = np.minimum(g["volnres"]*4, vol); land = np.clip(g["land"]/1e4, 0, 1); den = pop/.04; tot = pop.sum()
    if g["land"].max() > 1e4+1: print(city, "land max", g["land"].max())
    o = np.argsort(-den.ravel()); cp = np.cumsum(pop.ravel()[o])/tot; area = .04*np.arange(1, N*N+1)
    half = float(area[np.searchsorted(cp, .5)]); fl = 3.2; urb = den > 1500
    st = dict(city=city, people=round(tot), landKm2=round(float(land.sum()*.04)), felt=round(float((pop*den).sum()/tot)), urban=round(float(pop[urb].sum()/(urb.sum()*.04))), halfKm2=round(half, 1),
      over25=round(float(pop[den > 25000].sum()/tot), 3), over50=round(float(pop[den > 50000].sum()/tot), 3), peak=round(float(np.sort(den.ravel())[-25:].mean())),
      builtPP=round(float(vol.sum()/fl/tot), 1), homePP=round(float((vol-nres).sum()/fl/tot), 1), meanH=round(float((g["hgt"]*g["surf"]).sum()/max(1, g["surf"].sum())), 1),
      cover=round(float(g["surf"][urb].sum()/(urb.sum()*1e4)), 3), hist=[round(float(pop[(den >= a) & (den < b)].sum()/tot), 3) for a, b in ((0, 2e3), (2e3, 5e3), (5e3, 1e4), (1e4, 2e4), (2e4, 4e4), (4e4, 8e4), (8e4, 1e9))])
    d16 = np.clip(den/4, 0, 65535).astype("<u2"); fpp = np.where(pop > 4, vol/fl/np.maximum(pop, 1), 255); f8 = np.clip(fpp, 0, 255).astype("u1"); h8 = np.clip(g["hgt"]*3, 0, 255).astype("u1"); l8 = (land*255).astype("u1")
    (OUT/f"{city}.bin").write_bytes(d16.tobytes()+f8.tobytes()+h8.tobytes()+l8.tobytes()); (OUT/f"{city}.json").write_text(json.dumps(st)); print(st, flush=True)
if __name__ == "__main__": build(sys.argv[1])

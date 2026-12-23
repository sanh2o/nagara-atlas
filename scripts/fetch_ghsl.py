"""List or fetch the GHSL R2023A 100 m tiles that cover each city window. Usage: fetch_ghsl.py list|run"""
import math, sys, subprocess, pathlib, zipfile
from concurrent.futures import ThreadPoolExecutor
CITIES = dict(houston=(29.76,-95.40), barcelona=(41.40,2.15), singapore=(1.345,103.82), tokyo=(35.69,139.70),
              shenzhen=(22.58,114.02), mumbai=(19.09,72.93), manila=(14.58,121.03), lagos=(6.56,3.36),
              saopaulo=(-23.55,-46.63), bogota=(4.65,-74.08), buenosaires=(-34.62,-58.46),
              cairo=(30.05,31.25), nairobi=(-1.29,36.82), johannesburg=(-26.18,28.02),
              jakarta=(-6.23,106.84), bangkok=(13.75,100.52), hochiminh=(10.78,106.70))
HALF = 27000  # m; the 48 km window plus margin
B = "https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/"
S3 = "https://jrc-ghsl.s3.eu-central-1.amazonaws.com/"
P = {"pop":("GHS_POP_GLOBE_R2023A","GHS_POP_E2025_GLOBE_R2023A_54009_100"),
     "vol":("GHS_BUILT_V_GLOBE_R2023A","GHS_BUILT_V_E2025_GLOBE_R2023A_54009_100"),
     "volnres":("GHS_BUILT_V_GLOBE_R2023A","GHS_BUILT_V_NRES_E2025_GLOBE_R2023A_54009_100"),
     "hgt":("GHS_BUILT_H_GLOBE_R2023A","GHS_BUILT_H_ANBH_E2018_GLOBE_R2023A_54009_100"),
     "surf":("GHS_BUILT_S_GLOBE_R2023A","GHS_BUILT_S_E2025_GLOBE_R2023A_54009_100"),
     "land":("GHS_LAND_GLOBE_R2022A","GHS_LAND_E2018_GLOBE_R2022A_54009_100")}
COGS = {
    "pop":     S3 + "ghs-pop/r2023a/54009/100m/2025/GHS_POP_E2025_GLOBE_R2023A_54009_100_V1_0.tif",
    "vol":     S3 + "ghs-built-v/r2023a/54009/100m/2025/GHS_BUILT_V_E2025_GLOBE_R2023A_54009_100_V1_0.tif",
    "volnres": S3 + "ghs-built-v-nres/r2023a/54009/100m/2025/GHS_BUILT_V_NRES_E2025_GLOBE_R2023A_54009_100_V1_0.tif",
    "hgt":     S3 + "ghs-built-h-anbh/r2023a/54009/100m/2018/GHS_BUILT_H_ANBH_E2018_GLOBE_R2023A_54009_100_V1_0.tif",
    "surf":    S3 + "ghs-built-s/r2023a/54009/100m/2025/GHS_BUILT_S_E2025_GLOBE_R2023A_54009_100_V1_0.tif",
    "land":    S3 + "ghs-land/r2022a/54009/100m/2018/GHS_LAND_E2018_GLOBE_R2022A_54009_100_V1_0.tif",
}
RAW = pathlib.Path.home()/"nagaradata/raw/ghsl"
def moll(lat, lon):
    la, lo = math.radians(lat), math.radians(lon); t = la
    for _ in range(80): t -= (2*t+math.sin(2*t)-math.pi*math.sin(la))/(2+2*math.cos(2*t))
    R = 6378137; return 2*math.sqrt(2)/math.pi*R*lo*math.cos(t), math.sqrt(2)*R*math.sin(t)
def tiles():
    out = {}
    for n,(la,lo) in CITIES.items():
        for dy in (-1,0,1):
            for dx in (-1,0,1):
                x,y = moll(la+dy*HALF/111000, lo+dx*HALF/111000/math.cos(math.radians(la)))
                out.setdefault(f"R{int((9e6-y)//1e6)+1}_C{int((x+18041000)//1e6)+1}", set()).add(n)
    return out
def get(job):
    k, rc = job; d, f = P[k]; name = f"{f}_V1_0_{rc}.zip"; dst = RAW/name
    if dst.exists() and zipfile.is_zipfile(dst): return f"have {name}"
    u = f"{B}{d}/{f}/V1-0/tiles/{name}"
    for _ in range(8):
        subprocess.run(["curl","-sfL","-C","-","--connect-timeout","10","--speed-limit","20000","--speed-time","12","-o",str(dst),u])
        if dst.exists() and zipfile.is_zipfile(dst): return f"ok {name} {dst.stat().st_size/1e6:.0f}MB"
    return f"FAIL {name}"
if __name__ == "__main__":
    T = tiles(); jobs = [(k,t) for t in T for k in P]
    if sys.argv[1:] == ["list"]: print(T, len(jobs)); sys.exit()
    RAW.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(get, jobs): print(r, flush=True)

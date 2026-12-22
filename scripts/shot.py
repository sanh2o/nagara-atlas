"""Headless check. shot.py OUT WIDTH HEIGHT name:js[;name:js...]: runs each js, settles, saves a picture, prints page errors."""
import sys, time, http.server, threading, functools, pathlib
from playwright.sync_api import sync_playwright
W = pathlib.Path(__file__).resolve().parents[1]/"web"; out, w, h, jobs = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('content-security-policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'"); super().end_headers()  # same policy as FrontDoor
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(W))); threading.Thread(target=srv.serve_forever, daemon=True).start()
def ready(pg, want, limit):  # polls, because the page's policy forbids eval
    t = time.time()
    while time.time() - t < limit:
        r = pg.evaluate('window.__ready')
        if r and (want is None or r == want): return
        time.sleep(.15)
    raise TimeoutError(f'page not ready: {want}')
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); pg = b.new_page(viewport=dict(width=w, height=h)); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:600])); pg.on("console", lambda m: errs.append(m.text[:900]) if m.type in ("error", "warning") and "GPU stall" not in m.text else None)
    t = time.time(); pg.add_init_script("window.__hold=true"); pg.goto(f"http://127.0.0.1:{srv.server_port}/?still=1#" + (jobs[0].split(':')[0].split('@')[1] if '@' in jobs[0] else 'frame')); 
    try: ready(pg, None, 45)
    except Exception as e: errs.append("not ready")
    print("ready", round(time.time()-t, 1), "s")
    for j in jobs:
        n, js = j.split(":", 1); name, _, hsh = n.partition("@"); t = time.time()
        if hsh: pg.evaluate(f"location.hash='#{hsh}'"); ready(pg, hsh, 20)
        if js: pg.evaluate(js)
        pg.evaluate("window.__settle&&(__settle(),__draw(),__settle(),__draw())"); pg.wait_for_timeout(900); pg.screenshot(path=f"{out}/{name}.png", timeout=60000); ov = pg.evaluate("document.documentElement.scrollWidth-innerWidth"); print(name, round(time.time()-t, 1), "s", "overflow" if ov > 0 else "")
    print("errors:", errs[:8] or "none"); b.close()

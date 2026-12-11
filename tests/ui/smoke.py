"""Optional visual smoke test. Serves the site locally, swaps the database client for an
in-memory fake (tests/ui/fake-supabase.js) and takes screenshots at three screen sizes.
Usage: python3 tests/ui/smoke.py   (needs: pip install playwright && playwright install chromium)"""
import http.server, threading, pathlib, functools, sys, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ag2-shots'); OUT.mkdir(exist_ok=True)
FAKE = (ROOT / 'tests/ui/fake-supabase.js').read_text()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_port}'
SIZES = {'desktop': (1440, 900), 'tablet': (820, 1180), 'mobile': (390, 844)}
def page_for(browser, size, errors):
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]})
    ctx.route('**/js/core/supabase.js', lambda r: r.fulfill(body=FAKE, content_type='text/javascript'))
    ctx.route('**/fonts.g*', lambda r: r.abort())
    p = ctx.new_page()
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: m.type == 'error' and 'ERR_FAILED' not in m.text and errors.append(m.text))
    return p
errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, size in SIZES.items():
        p = page_for(b, size, errors)
        for path, shot in [('/index.html', 'home'), ('/services.html', 'services'), ('/careers.html', 'careers')]:
            p.goto(BASE + path); p.wait_for_selector('main'); p.wait_for_timeout(500); p.screenshot(path=str(OUT / f'{name}-{shot}.png'))
        for who, pages in [('boss', ['overview', 'employees', 'employees/e2', 'management', 'management/changes', 'bookings']), ('jay', ['overview', 'profile', 'employees'])]:
            p.goto(BASE + '/staff/login.html'); p.evaluate(f"localStorage.setItem('fake-as','{who}')")
            for pg in pages:
                p.goto(BASE + '/staff/index.html#/' + pg); p.reload(); p.wait_for_selector('.portal'); p.wait_for_timeout(600)
                p.screenshot(path=str(OUT / f"{name}-{who}-{pg.replace('/', '_')}.png"), full_page=(pg == 'management'))
        p.context.close()
    b.close()
print(json.dumps({'errors': errors[:20], 'shots': str(OUT)}, indent=1))

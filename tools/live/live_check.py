"""Looks at the live shop and confirms the test changes show (MODE=changed) or are gone (MODE=restored).
It never signs in: it only reads public pages."""
import os, pathlib, sys, time
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE", "https://athletica-store.vercel.app")
MODE = pathlib.Path(__file__).with_name("mode").read_text().strip()
STEM = "2x-tacos-goma-tpu-botas-futbol-adidas-studiamonds-"
A, B, C, E, NEW = STEM + "oro-gold", STEM + "rojo-red", STEM + "naranja-orange", STEM + "amarillo-yellow", "live-test-boot"
ROWS = ["brands", "featured", "clubs", "style", "spain", "women", "nations", "balls", "gloves", "futsalAdidas", "futsalNike", "turf"]
shots = pathlib.Path("shots"); shots.mkdir(exist_ok=True)
results = []

with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 1280, "height": 900})

    def check(label, path, test, shot=None):
        """The shop refreshes its copy about once a minute, so keep looking for up to 4 minutes."""
        end = time.time() + 240
        while True:
            try:
                response = page.goto(BASE + path, wait_until="domcontentloaded")
                page.locator("main").wait_for(timeout=15000)
                if path.startswith("/search"):
                    page.locator("main [data-count]").wait_for(timeout=15000)
                ok = bool(test(response.status, page.locator("body").text_content().lower()))
            except Exception as e:
                ok = False
                print("retry", label, str(e).splitlines()[0])
            if ok or time.time() > end:
                break
            time.sleep(10)
        if shot:
            page.screenshot(path=str(shots / f"{MODE}-{shot}.png"), full_page=shot == "home")
        results.append((label, ok, path))
        print("PASS" if ok else "FAIL", label, path, flush=True)

    has = lambda sel: page.locator(sel).count() > 0
    link = lambda s: f'main a[href="/p/{s}"]'

    if MODE == "changed":
        check("Changed name, description, price, sizes and out of stock", f"/p/{A}",
              lambda s, t: all(w in t for w in ["live test renamed studs", "live test description", "79.99", "37", "out of stock"]), "edited")
        check("Hidden product page is gone", f"/p/{B}", lambda s, t: s == 404)
        check("Hidden product is not in search", "/search?q=studiamonds", lambda s, t: has(link(E)) and not has(link(B)))
        check("Deleted product page is gone", f"/p/{C}", lambda s, t: s == 404)
        check("Deleted product is not in search", "/search?q=studiamonds", lambda s, t: has(link(E)) and not has(link(C)))
        check("Affiliate link gives Buy now", f"/p/{E}", lambda s, t: has(f'main a[href="/go/{E}"]'), "buy-now")
        hop = page.request.get(f"{BASE}/go/{E}", max_redirects=0)
        ok = hop.status == 302 and hop.headers.get("location") == "https://example.com/live-test"
        results.append(("Buy now sends the shopper to the link", ok, f"/go/{E}")); print("PASS" if ok else "FAIL", "Buy now redirect", hop.status)
        check("New product has its page", f"/p/{NEW}",
              lambda s, t: s == 200 and all(w in t for w in ["live test new boot", "55.00", "41", "live test long description", "live test headline", "blue", "women"]), "new")
        picture = page.request.get(f"{BASE}/img/00000000-0000-4000-8000-0000000000aa")
        ok = picture.status == 200 and picture.headers.get("content-type") == "image/png"
        results.append(("Uploaded picture is served", ok, "/img/…")); print("PASS" if ok else "FAIL", "Uploaded picture", picture.status)
        check("New product is in search", "/search?q=LIVE+TEST", lambda s, t: has(link(NEW)))
        check("New brand has its page", "/brand/livetestbrand", lambda s, t: s == 200 and has(link(NEW)))
        check("New product is in its category", "/c/boots", lambda s, t: has(link(NEW)))
        check("Announcement text and button", "/", lambda s, t: "live test strip" in t and has('a[href="/c/balls"]:text-is("Live button")'))
        check("Top slide", "/", lambda s, t: all(w in t for w in ["live test hero", "live hero sentence", "live hero button"]), "home")
        for r in ROWS:
            check(f"Home row {r}", "/", lambda s, t, r=r: f"live test {r.lower()}" in t and has(f'a[href="/search?q=live-{r}"]'))
        check("Category name in the menu", "/c/balls", lambda s, t: "live test boots" in t)
    else:
        check("Edited product is back to the original", f"/p/{A}",
              lambda s, t: s == 200 and "live test" not in t and "price coming soon" in t and "out of stock" not in t, "edited")
        check("Hidden product is back", f"/p/{B}", lambda s, t: s == 200)
        check("Deleted product is back", f"/p/{C}", lambda s, t: s == 200)
        check("Buy now is gone", f"/p/{E}", lambda s, t: s == 200 and not has(f'main a[href="/go/{E}"]'))
        check("Test product is gone", f"/p/{NEW}", lambda s, t: s == 404)
        check("Home page is back to the original", "/", lambda s, t: "live test" not in t and "live hero" not in t and "thousands of football products" in t, "home")
        check("Category menu is back", "/c/balls", lambda s, t: "live test" not in t)

summary = ["| Live shop check | Result | Page |", "|---|---|---|"] + [f"| {l} | {'PASS' if ok else 'FAIL'} | {path} |" for l, ok, path in results]
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a").write("\n".join(summary) + "\n")
passed = sum(ok for _, ok, _ in results)
print(f"{passed} of {len(results)} passed")
sys.exit(0 if passed == len(results) else 1)

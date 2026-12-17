"""Takes screenshots of the built store (desktop + mobile) into frontend/preview/."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:3100")
OUT = os.path.join(os.path.dirname(__file__), "..", "preview")
os.makedirs(OUT, exist_ok=True)
cat = json.load(open(os.path.join(os.path.dirname(__file__), "..", "data", "catalog.json")))
boot = next(c for c in cat if c["c"] == "boots" and "Predator" in c["n"] and c["a"] == "a")
PAGES = [("home", "/"), ("boots", "/c/boots"), ("boots-filtered", "/c/boots?brand=Nike&color=white"), ("product", f"/p/{boot['s']}"),
         ("brands", "/brands"), ("search", "/search?q=predator"), ("gloves", "/c/goalkeeper-gloves"), ("jerseys", "/c/jerseys")]
VPS = {"desktop": (1440, 900), "mobile": (390, 844)}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vp, (w, h) in VPS.items():
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
        page = ctx.new_page()
        for name, path in PAGES:
            if vp == "mobile" and name not in ("home", "boots", "product", "boots-filtered"):
                continue
            page.goto(BASE + path, wait_until="load")
            # scroll to trigger lazy images
            for _ in range(40):
                page.evaluate("window.scrollBy(0, 700)"); page.wait_for_timeout(120)
                if page.evaluate("window.scrollY + innerHeight >= document.documentElement.scrollHeight - 5"): break
            page.wait_for_timeout(1200)
            page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(400)
            page.screenshot(path=f"{OUT}/{name}-{vp}.jpg", type="jpeg", quality=70, full_page=True)
            broken = page.evaluate("[...document.images].filter(i => i.complete && i.naturalWidth === 0).length")
            print(vp, name, "broken images:", broken, flush=True)
        ctx.close()
    ARROWS = """[...document.querySelectorAll('button[aria-label="Next slide"],button[aria-label="Previous slide"],button[aria-label="Scroll left"],button[aria-label="Scroll right"]')].filter(e => getComputedStyle(e).display !== 'none' && e.offsetWidth > 0).length"""
    DOTS = """[...document.querySelectorAll('[aria-label^="Go to slide"]')].findIndex(b => b.className.includes('w-8'))"""
    # 1) DESKTOP: no arrow buttons, drag the hero and a row with the mouse
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page(); page.goto(BASE + "/", wait_until="load"); page.wait_for_timeout(1000)
    print("DESKTOP visible arrow buttons (want >0):", page.evaluate(ARROWS), flush=True)
    rows = page.evaluate("""[...document.querySelectorAll('section[data-banner]')].map(sec => { const links=[...sec.querySelectorAll('a')]; const im=links[0].querySelector('img').parentElement.getBoundingClientRect(); return {n: links.length, w: Math.round(im.width), h: Math.round(im.height)} })""")
    srcs = page.evaluate("""[...document.querySelectorAll('section[data-banner] img')].map(i => i.getAttribute('src').split('?')[0])""")
    print(f"BANNER photos: {len(srcs)} tiles, {len(set(srcs))} different photos (repeats: {len(srcs)-len(set(srcs))})", flush=True)
    for sec_i in range(len(rows)):
        page.locator('section[data-banner]').nth(sec_i).scroll_into_view_if_needed(); page.wait_for_timeout(250)
    page.wait_for_timeout(1500)
    bad = page.evaluate("""[...document.querySelectorAll('section[data-banner] img')].filter(i => !(i.complete && i.naturalWidth > 0)).length""")
    print(f"BANNER photos that failed to load: {bad}", flush=True)
    urls = page.evaluate("""[...new Set([...document.querySelectorAll('section[data-banner] img')].map(i => i.src))]""")
    dead = []
    for u in urls:
        try:
            r = page.request.get(u, timeout=20000)
            if r.status != 200: dead.append((u.split('?')[0].split('/')[-1], r.status))
        except Exception as e:
            dead.append((u.split('?')[0].split('/')[-1], str(e)[:40]))
    print(f"BANNER photo links checked: {len(urls)}; dead links: {len(dead)} {dead}", flush=True)
    for i, r in enumerate(rows, 1):
        print(f"BANNER row {i}: {r['n']} banners, each {r['w']} x {r['h']}", flush=True)
    for i in (1, 2, 6, 8):
        sec = page.locator('section[data-banner]').nth(i - 1); sec.scroll_into_view_if_needed(); page.wait_for_timeout(600)
        sec.screenshot(path=f"{OUT}/check-banner-row-{i}.jpg", type="jpeg", quality=70)
    page.evaluate("window.scrollTo(0,0)")
    d0 = page.evaluate(DOTS)
    page.mouse.move(1100, 300); page.mouse.down(); page.mouse.move(700, 300, steps=10); page.mouse.move(300, 300, steps=10); page.mouse.up(); page.wait_for_timeout(900)
    d1 = page.evaluate(DOTS)
    page.mouse.move(300, 300); page.mouse.down(); page.mouse.move(700, 300, steps=10); page.mouse.move(1100, 300, steps=10); page.mouse.up(); page.wait_for_timeout(900)
    d2 = page.evaluate(DOTS)
    print(f"DESKTOP hero mouse-drag: slide {d0} -> {d1} (drag left) -> {d2} (drag right)", flush=True)
    row = page.locator("[data-swipe-row]").nth(2); row.scroll_into_view_if_needed(); page.wait_for_timeout(400)
    box = row.bounding_box(); y = box["y"] + box["height"] / 2
    l0 = row.evaluate("e => e.scrollLeft")
    page.mouse.move(box["x"] + 900, y); page.mouse.down(); page.mouse.move(box["x"] + 600, y, steps=10); page.mouse.move(box["x"] + 300, y, steps=10); page.mouse.up(); page.wait_for_timeout(500)
    l1 = row.evaluate("e => e.scrollLeft")
    print(f"DESKTOP row mouse-drag: scrollLeft {l0:.0f} -> {l1:.0f}", flush=True)
    page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(300)
    page.screenshot(path=f"{OUT}/check-desktop-arrows-top.jpg", type="jpeg", quality=70)
    row.scroll_into_view_if_needed(); page.wait_for_timeout(400)
    page.screenshot(path=f"{OUT}/check-desktop-arrows-rows.jpg", type="jpeg", quality=70)
    ctx.close()
    # TABLET: no arrows, swipe works
    ctx = b.new_context(viewport={"width": 820, "height": 1180}, has_touch=True, is_mobile=True)
    page = ctx.new_page(); page.goto(BASE + "/", wait_until="load"); page.wait_for_timeout(1000)
    print("TABLET visible arrow buttons (want 0):", page.evaluate(ARROWS), flush=True)
    page.screenshot(path=f"{OUT}/check-tablet-top.jpg", type="jpeg", quality=70)
    ctx.close()
    # 2) PHONE: no arrow buttons, swipe the hero with a finger, scroll a row with a finger
    ctx = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page = ctx.new_page(); page.goto(BASE + "/", wait_until="load"); page.wait_for_timeout(1000)
    cdp = ctx.new_cdp_session(page)
    print("PHONE visible arrow buttons (want 0):", page.evaluate(ARROWS), flush=True)
    def swipe(x1, x2, y):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x1, "y": y}]})
        for k in range(1, 9):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x1 + (x2 - x1) * k / 8, "y": y}]}); page.wait_for_timeout(15)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); page.wait_for_timeout(900)
    a0 = page.evaluate(DOTS); swipe(320, 60, 380); a1 = page.evaluate(DOTS); swipe(60, 320, 380); a2 = page.evaluate(DOTS)
    print(f"PHONE hero swipe: slide {a0} -> {a1} (swipe left) -> {a2} (swipe right)", flush=True)
    row = page.locator("[data-swipe-row]").nth(2); row.scroll_into_view_if_needed(); page.wait_for_timeout(400)
    box = row.bounding_box(); y = box["y"] + box["height"] / 2
    l0 = row.evaluate("e => e.scrollLeft"); swipe(330, 60, y); l1 = row.evaluate("e => e.scrollLeft")
    print(f"PHONE row swipe: scrollLeft {l0:.0f} -> {l1:.0f}", flush=True)
    page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(300)
    page.screenshot(path=f"{OUT}/check-phone-no-arrows-top.jpg", type="jpeg", quality=70)
    ctx.close()
    b.close()

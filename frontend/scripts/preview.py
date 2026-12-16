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
    # swipe test on a touch phone: swipe the hero left, the slide dot should move on
    ctx = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page = ctx.new_page(); page.goto(BASE + "/", wait_until="load"); page.wait_for_timeout(800)
    cdp = ctx.new_cdp_session(page)
    def active():
        return page.evaluate("[...document.querySelectorAll('[aria-label^=\"Go to slide\"]')].findIndex(b => b.className.includes('w-8'))")
    def swipe(x1, x2, y=380):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x1, "y": y}]})
        for k in range(1, 9):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x1 + (x2 - x1) * k / 8, "y": y}]}); page.wait_for_timeout(15)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); page.wait_for_timeout(900)
    a0 = active(); swipe(320, 60); a1 = active(); swipe(60, 320); a2 = active()
    arrows = page.evaluate("[...document.querySelectorAll('button[aria-label=\"Next slide\"],button[aria-label=\"Scroll right\"]')].filter(b => b.offsetParent !== null).length")
    print(f"SWIPE TEST mobile: slide {a0} -> {a1} (swipe left) -> {a2} (swipe right); visible arrow buttons on phone: {arrows}", flush=True)
    ctx.close()
    b.close()

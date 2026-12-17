"""Open Football Mania and our store in a real (headed) Chrome at 1920 x 1080, measure the home page structure, take screenshots."""
import json, os, sys, time
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(__file__), "..", "compare"); os.makedirs(OUT, exist_ok=True)
SITES = {"fm": "https://www.futbolmania.com/es/", "mine": os.environ.get("MINE", "https://athletica-shop.vercel.app/")}

FM_JS = """() => {
  const r = e => { const b = e.getBoundingClientRect(); return {x: Math.round(b.left + scrollX), y: Math.round(b.top + scrollY), w: Math.round(b.width), h: Math.round(b.height)}; };
  const q = s => document.querySelector(s);
  const out = {page_w: document.documentElement.clientWidth, page_h: document.documentElement.scrollHeight, rows: []};
  if (q('header')) out.header = r(q('header'));
  if (q('footer')) out.footer = r(q('footer'));
  if (q('.home-top-carousel')) out.hero = r(q('.home-top-carousel'));
  if (q('.home-columns')) out.home_columns = r(q('.home-columns'));
  const hc = q('.home-container');
  if (hc) [...hc.children].forEach((ul, i) => {
    const prod = ul.querySelector('.owl-theme-product-carousel, .products-grid');
    const ban = ul.querySelector('.home-carousel');
    const stat = ul.querySelectorAll('li.row-item');
    const kind = prod ? 'product' : ban ? 'banner-carousel' : stat.length ? 'banner-static' : 'other';
    const tile = prod ? ul.querySelector('.owl-item') : ban ? ul.querySelector('.owl-item') : stat[0];
    const vis = (prod || ban) ? ul.querySelectorAll('.owl-item.active').length : stat.length;
    const img = ul.querySelector('img');
    out.rows.push({i, kind, row: r(ul), tile: tile ? r(tile) : null, img: img ? r(img) : null, visible: vis, title: (ul.querySelector('h1,.carousel-title')||{}).textContent?.trim().slice(0,30)});
  });
  return out;
}"""
MINE_JS = """() => {
  const r = e => { const b = e.getBoundingClientRect(); return {x: Math.round(b.left + scrollX), y: Math.round(b.top + scrollY), w: Math.round(b.width), h: Math.round(b.height)}; };
  const q = s => document.querySelector(s);
  const out = {page_w: document.documentElement.clientWidth, page_h: document.documentElement.scrollHeight, rows: []};
  if (q('header')) out.header = r(q('header'));
  if (q('footer')) out.footer = r(q('footer'));
  const kids = [...document.querySelector('main').children];
  kids.forEach((s, i) => {
    const hero = s.getAttribute('aria-roledescription') === 'carousel';
    if (hero) { out.hero = r(s); return; }
    const ban = s.hasAttribute('data-banner');
    const scroller = s.querySelector('[data-swipe-row]');
    const tile = scroller ? scroller.firstElementChild : (ban ? s.querySelector('a') : null);
    const img = s.querySelector('img');
    let vis = 0;
    if (scroller) { const sb = scroller.getBoundingClientRect(); vis = [...scroller.children].filter(c => { const b = c.getBoundingClientRect(); return b.left >= sb.left - 2 && b.right <= sb.right + 2; }).length; }
    else if (ban) vis = s.querySelectorAll('a').length;
    out.rows.push({i, kind: ban ? (scroller ? 'banner-carousel' : 'banner-static') : (scroller ? 'product' : 'other'), row: r(s), tile: tile ? r(tile) : null, img: img ? r(img) : null, visible: vis, title: (s.querySelector('h2')||{}).textContent?.trim().slice(0,30)});
  });
  return out;
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(headless=False, args=["--window-size=1920,1080"])
    result = {}
    for key, url in SITES.items():
        ctx = b.new_context(viewport={"width": 1920, "height": 1080}, locale="es-ES" if key == "fm" else "en-GB")
        page = ctx.new_page()
        try:
            page.goto(url, wait_until="load", timeout=60000)
        except Exception as e:
            print(key, "goto problem:", str(e)[:120], flush=True)
        page.wait_for_timeout(4000)
        title = page.title(); print(f"[{key}] title: {title}", flush=True)
        if "moment" in title.lower() or "attention" in title.lower() or "cloudflare" in title.lower():
            print(f"[{key}] BLOCKED by a bot check", flush=True)
            page.screenshot(path=f"{OUT}/{key}-blocked.jpg", type="jpeg", quality=70); result[key] = {"blocked": True}; ctx.close(); continue
        for sel in ['button:has-text("Aceptar todas")', 'button:has-text("Aceptar")', 'a:has-text("Aceptar")', '#onetrust-accept-btn-handler', 'button:has-text("Accept")']:
            try:
                el = page.locator(sel).first
                if el.is_visible(timeout=800): el.click(timeout=2000); print(f"[{key}] clicked cookie button {sel}", flush=True); break
            except Exception: pass
        page.wait_for_timeout(1000)
        H = page.evaluate("document.documentElement.scrollHeight")
        y = 0
        while y < H:
            page.evaluate(f"window.scrollTo(0,{y})"); page.wait_for_timeout(180); y += 500; H = page.evaluate("document.documentElement.scrollHeight")
        page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(1200)
        data = page.evaluate(FM_JS if key == "fm" else MINE_JS)
        result[key] = data
        for n, sy in enumerate([0, 900, 1800, 2700, 3600, 4500, 5400]):
            page.evaluate(f"window.scrollTo(0,{sy})"); page.wait_for_timeout(500)
            page.screenshot(path=f"{OUT}/{key}-{n}.jpg", type="jpeg", quality=65)
        ctx.close()
    b.close()
json.dump(result, open(f"{OUT}/structure.json", "w"), indent=1)
for key, d in result.items():
    if d.get("blocked"): continue
    print(f"\n=== {key}: page {d['page_w']} wide, {d['page_h']} tall; hero {d.get('hero')}; header {d.get('header')}", flush=True)
    for r_ in d["rows"]:
        t = r_["tile"] or {}
        print(f"  row {r_['i']:>2} {r_['kind']:<16} x={r_['row']['x']:<5} w={r_['row']['w']:<5} h={r_['row']['h']:<5} | tile {t.get('w')}x{t.get('h')} | visible {r_['visible']} | {r_.get('title')}", flush=True)

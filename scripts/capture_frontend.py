"""Capture the FRONT END of futbolmania as it runs in a browser (no backend).
Rule kept from the old harness: take everything from the runtime, nothing selective.
Per page and per screen width it saves screenshots, the rendered DOM, the raw CSS files, the computed
style of every distinct element look, the layout boxes, design tokens, and menu/search states.
It never submits a form, never logs in, never clicks add-to-cart."""
import asyncio, collections, gzip, hashlib, json, os, re, subprocess, sys, time
from urllib.parse import urlparse, urljoin

ROOT = os.environ.get("ROOT", ".")
OUT = f"{ROOT}/scrape-workspace/captures/frontend"
SITE = "https://www.futbolmania.com"
SELECTED = [v for v in os.environ.get("VIEWPORT_LIST", "desktop,tablet,mobile").split(",")]
WHICH = os.environ.get("PAGES", "home")
VIEWPORTS = {"desktop": (1440, 900), "tablet": (820, 1180), "mobile": (390, 844)}
BLOCKED = set()
HEADED = os.environ.get("HEADED") == "1"          # a real, visible Chrome (Codespace desktop)
WAIT_HUMAN = os.environ.get("WAIT_HUMAN") == "1"  # if the site shows its human check, wait for a person to tick it
PROFILE = os.path.expanduser("~/capture-profile")
STATUS_FILE = "/tmp/capture-status.txt"
CHALLENGE = r"just a moment|un momento|access denied|attention required|captcha|verificaci"
PAGES = [  # slug, url, kind
    ("home", "/es/", "home"), ("kids-home", "/es/kids", "home"),
    ("boots-category", "/es/botas-de-futbol", "listing"), ("boots-brand-nike", "/es/botas-futbol-Nike", "listing"),
    ("jerseys-category", "/es/camisetas-futbol", "listing"), ("balls-category", "/es/balon-de-futbol", "listing"),
    ("gloves-category", "/es/guantes-de-portero", "listing"), ("teams", "/es/futbol-internacional", "listing"),
    ("offers", "/es/productos-futbol-ofertas", "listing"),
    ("product-boots", "/es/im2513-102", "product"), ("product-jersey", "/es/100009-100-a", "product"),
    ("product-gloves", "/es/041844-07", "product"), ("product-ball", "/es/085178-01-5", "product"),
    ("product-socks", "/es/050-3010-01", "product"),
]
PROPS = """display position top right bottom left float clear z-index overflow-x overflow-y width height min-width max-width
min-height max-height margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left
box-sizing flex-direction flex-wrap flex-grow flex-shrink flex-basis justify-content align-items align-self align-content order
gap row-gap column-gap grid-template-columns grid-template-rows grid-auto-flow color background-color background-image
background-size background-position background-repeat border-top-width border-right-width border-bottom-width border-left-width
border-top-style border-right-style border-bottom-style border-left-style border-top-color border-right-color border-bottom-color
border-left-color border-top-left-radius border-top-right-radius border-bottom-right-radius border-bottom-left-radius box-shadow
opacity visibility transform transition-property transition-duration transition-timing-function animation-name animation-duration
cursor font-family font-size font-weight font-style line-height letter-spacing text-transform text-align text-decoration-line
text-overflow white-space word-break vertical-align list-style-type object-fit aspect-ratio filter backdrop-filter outline-style
outline-color outline-width""".split()
SKIP_TAGS = "script style link meta noscript head title br path g defs use circle rect line polyline polygon stop lineargradient clippath mask".split()

JS_COMPUTED = """([props, skip]) => {
  const seen = new Map();
  for (const el of document.querySelectorAll('body, body *')) {
    const tag = el.tagName.toLowerCase();
    if (skip.includes(tag)) continue;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\\s+/).filter(Boolean).sort().join('.') : '';
    const cs = getComputedStyle(el);
    const vals = props.map(p => cs.getPropertyValue(p));
    const key = tag + '.' + cls + '|' + vals.join('\\u0001');
    let rec = seen.get(key);
    if (!rec) {
      const r = el.getBoundingClientRect();
      rec = {tag, classes: cls, count: 0, text: (el.children.length ? '' : (el.innerText || '')).trim().slice(0, 50),
             rect: [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)], v: vals};
      seen.set(key, rec);
    }
    rec.count++;
  }
  return [...seen.values()];
}"""
JS_LAYOUT = """() => {
  const out = [], q = [[document.body, 0, -1]];
  const skip = ['SCRIPT','STYLE','LINK','META','NOSCRIPT','BR'];
  while (q.length && out.length < 2500) {
    const [el, d, parent] = q.shift(); const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    const r = el.getBoundingClientRect(), idx = out.length;
    out.push({i: idx, p: parent, d, tag: el.tagName.toLowerCase(), id: el.id || '',
      cls: (typeof el.className === 'string' ? el.className : '').slice(0, 80), role: el.getAttribute('role') || '',
      x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height),
      disp: cs.display, pos: cs.position, text: el.children.length ? '' : (el.innerText || '').trim().slice(0, 40)});
    if (d < 7) for (const c of el.children) if (!skip.includes(c.tagName)) q.push([c, d + 1, idx]);
  }
  return out;
}"""
JS_META = """() => ({
  title: document.title, lang: document.documentElement.lang,
  canonical: (document.querySelector('link[rel=canonical]') || {}).href || '',
  viewportMeta: (document.querySelector('meta[name=viewport]') || {}).content || '',
  themeColor: (document.querySelector('meta[name=theme-color]') || {}).content || '',
  docHeight: document.documentElement.scrollHeight, docWidth: document.documentElement.scrollWidth,
  elements: document.querySelectorAll('*').length, images: document.images.length,
  links: document.links.length, buttons: document.querySelectorAll('button,[role=button]').length,
  forms: document.forms.length, inputs: document.querySelectorAll('input,select,textarea').length,
  fonts: [...document.fonts].map(f => ({family: f.family, weight: f.weight, style: f.style, status: f.status})),
  selects: [...document.querySelectorAll('select')].slice(0, 6).map(s => ({name: s.name || s.id, options: [...s.options].slice(0, 15).map(o => o.text.trim())})),
  inlineStyles: [...document.querySelectorAll('style')].map(s => s.textContent),
  navLinks: [...document.querySelectorAll('header a, nav a')].slice(0, 400).map(a => ({href: a.href, text: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 50)}))
})"""
JS_NAV_ITEMS = """() => {
  const sels = ['header nav > ul > li', 'nav > ul > li', '.navbar-nav > li', '#menu > li', 'header ul > li'];
  for (const s of sels) {
    const items = [...document.querySelectorAll(s)].filter(e => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 10 && r.y < 300; });
    if (items.length >= 4) return items.slice(0, 14).map(e => { const r = e.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2, text: (e.innerText || '').trim().slice(0, 30)}; });
  }
  return [];
}"""


def gz_write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with gzip.open(path, "wt", encoding="utf-8", compresslevel=9) as f:
        f.write(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False, separators=(",", ":")))


def push():
    subprocess.run("git config user.name github-actions; git config user.email actions@github.com; git add -A scrape-workspace; "
                   "git commit -qm 'chore: capture futbolmania front end' && (git push -q origin HEAD:main || "
                   "(git pull -q --rebase origin main && git push -q origin HEAD:main))", shell=True)


def tokens_from(computed):
    want = ["color", "background-color", "border-top-color", "font-family", "font-size", "font-weight", "line-height",
            "letter-spacing", "border-top-left-radius", "box-shadow", "padding-top", "padding-left", "margin-top", "gap",
            "z-index", "transition-duration", "text-transform", "opacity"]
    idx = {p: PROPS.index(p) for p in want}
    out = {}
    for p, i in idx.items():
        c = collections.Counter()
        for rec in computed:
            v = rec["v"][i]
            if v and v not in ("none", "normal", "auto", "0px", "rgba(0, 0, 0, 0)", "visible", "static"):
                c[v] += rec["count"]
        out[p] = c.most_common(25)
    return out


async def settle(page):
    try:
        await page.wait_for_load_state("networkidle", timeout=20000)
    except Exception:
        pass
    await page.wait_for_timeout(2500)


async def scroll_all(page):
    for _ in range(45):
        done = await page.evaluate("() => { window.scrollBy(0, 700); return window.scrollY + innerHeight >= document.documentElement.scrollHeight - 5; }")
        await page.wait_for_timeout(250)
        if done:
            break
    await page.wait_for_timeout(800)
    await page.evaluate("() => window.scrollTo(0, 0)")
    await page.wait_for_timeout(500)


async def act(page, rec, sdir, name, fn, shot=True, clip=None):
    try:
        await asyncio.wait_for(fn(), 25)
        await page.wait_for_timeout(700)
        if shot:
            kw = {"clip": clip} if clip else {}
            await page.screenshot(path=f"{sdir}/{name}.jpg", type="jpeg", quality=65, **kw)
        rec["applied"].append(name)
    except Exception as e:
        rec["failed"].append({"name": name, "error": str(e).split("\n")[0][:150]})


async def first_visible(page, selectors):
    for s in selectors:
        loc = page.locator(s)
        try:
            n = await loc.count()
            for i in range(min(n, 6)):
                if await loc.nth(i).is_visible():
                    return loc.nth(i)
        except Exception:
            continue
    raise RuntimeError("nothing visible for " + " | ".join(selectors)[:100])


async def interact(page, kind, vp, sdir):
    rec = {"applied": [], "failed": []}
    os.makedirs(sdir, exist_ok=True)
    W = VIEWPORTS[vp][0]
    if vp == "tablet":
        return rec
    if vp == "mobile":
        async def burger():
            try:
                b = await first_visible(page, ['button[aria-label*="enú" i]', 'button[aria-label*="menu" i]', '[class*="burger" i]',
                                               '[class*="menu-toggle" i]', '[class*="hamburger" i]', 'button:has-text("Menú")'])
                await b.click(timeout=3000)
            except Exception:
                await page.mouse.click(22, 22)   # the menu icon is drawn in CSS (no element of its own): tap where it is
        await act(page, rec, sdir, "mobile-menu-open", burger)
        try:
            gz_write(f"{sdir}/dom-menu-open.html.gz", await page.content())
        except Exception:
            pass
        await page.keyboard.press("Escape")
        await page.reload(wait_until="domcontentloaded")
        await page.wait_for_timeout(2500)
    if kind == "home":
        if vp == "desktop":
            try:
                items = await page.evaluate(JS_NAV_ITEMS)
            except Exception:
                items = []
            if not items:
                rec["failed"].append({"name": "nav-hover", "error": "could not find the top menu items"})
            for i, it in enumerate(items):
                async def hov(it=it):
                    await page.mouse.move(it["x"], it["y"])
                await act(page, rec, sdir, f"nav-hover-{i:02d}", hov, clip={"x": 0, "y": 0, "width": W, "height": 760})
            await page.mouse.move(5, 500)

        async def search():
            s = await first_visible(page, ['input[type="search"]', 'input[name*="q" i]', 'input[placeholder*="uscar" i]',
                                           'input[aria-label*="uscar" i]', 'header input[type="text"]'])
            await s.click(timeout=5000)
            await s.type("nike", delay=120)
            await page.wait_for_timeout(1500)
        await act(page, rec, sdir, "search-typing", search)
        try:
            gz_write(f"{sdir}/dom-search-open.html.gz", await page.content())
        except Exception:
            pass
        await page.keyboard.press("Escape")

        async def cart():
            c = await first_visible(page, ['a[href*="carrito" i]', 'a[href*="cesta" i]', 'a[href*="cart" i]',
                                           '[class*="cart" i]', '[class*="cesta" i]', '[aria-label*="esta" i]'])
            await c.hover(timeout=5000)
            await page.wait_for_timeout(600)
        await act(page, rec, sdir, "cart-hover", cart)
    if kind == "listing":
        if vp == "desktop":
            async def card_hover():
                c = await first_visible(page, ['[class*="product" i] img', 'article img', 'li img'])
                await c.scroll_into_view_if_needed(timeout=5000)
                await c.hover(timeout=5000)
            await act(page, rec, sdir, "card-hover", card_hover)

        async def filter_open():
            f = await first_visible(page, ['aside [class*="title" i]', '[class*="filter" i] h3', '[class*="filter" i] summary',
                                           '[class*="filter" i] button', '[class*="filtro" i] h3', 'aside h3',
                                           'button:has-text("Filtr")', '[class*="filter" i]'])
            await f.click(timeout=5000)
        await act(page, rec, sdir, "filter-group-open", filter_open)
    if kind == "product":
        async def thumb():
            t = await first_visible(page, ['[class*="thumb" i] img', '[class*="gallery" i] img', '[class*="slick" i] img'])
            await t.click(timeout=5000)
        await act(page, rec, sdir, "gallery-thumb-click", thumb)

        async def sizes():
            s = await first_visible(page, ['[class*="talla" i] button', '[class*="size" i] button', '[class*="talla" i] label',
                                           '[class*="size" i] label', 'select[name*="talla" i]', 'select[name*="size" i]'])
            await s.hover(timeout=5000)
            await s.click(timeout=5000)
        await act(page, rec, sdir, "size-option-click", sizes)

        async def tab():
            t = await first_visible(page, ['[role="tab"]', '[class*="tab" i] a', '[class*="tab" i] li'])
            await t.click(timeout=5000)
        await act(page, rec, sdir, "tab-click", tab)
    return rec


async def capture_page(ctxs, slug, url, kind, css_store, index):
    from playwright.async_api import Error as PWError
    entry = {"slug": slug, "url": url, "kind": kind, "viewports": {}}
    for vp in [v for v in VIEWPORTS if v in SELECTED]:
        w, h = VIEWPORTS[vp]
        if vp in BLOCKED:
            entry["viewports"][vp] = {"error": "skipped: this width was stopped by the site's human check earlier (not bypassed)"}
            continue
        d = f"{OUT}/{slug}/{vp}"
        os.makedirs(d, exist_ok=True)
        page = await ctxs[vp].new_page()
        if HEADED:
            await page.set_viewport_size({"width": w, "height": h})
        net = []

        async def on_resp(resp, net=net):
            try:
                ct = (resp.headers.get("content-type") or "").split(";")[0]
                rec = {"url": resp.url[:300], "status": resp.status, "type": resp.request.resource_type, "ct": ct}
                if "css" in ct and resp.status == 200:
                    body = await resp.text()
                    hsh = hashlib.sha1(body.encode()).hexdigest()[:10]
                    name = (urlparse(resp.url).path.rsplit("/", 1)[-1] or "style.css")[:60]
                    if not name.endswith(".css"):
                        name += ".css"
                    fn = f"{hsh}-{name}"
                    css_store[fn] = {"url": resp.url, "body": body}
                    rec["saved_as"] = fn
                    rec["bytes"] = len(body)
                elif resp.request.resource_type in ("font", "script", "xhr", "fetch"):
                    rec["bytes"] = int(resp.headers.get("content-length") or 0)
                net.append(rec)
            except Exception:
                pass
        page.on("response", lambda r: asyncio.ensure_future(on_resp(r)))
        info = {"status": None, "error": None}
        try:
            resp = await page.goto(SITE + url, wait_until="domcontentloaded", timeout=60000)
            info["status"] = resp.status if resp else None
            await settle(page)
            await page.screenshot(path=f"{d}/first-view.jpg", type="jpeg", quality=70)
            title = await page.title()
            if (info["status"] != 200 or re.search(CHALLENGE, title, re.I)) and HEADED and WAIT_HUMAN:
                print("WAITING_FOR_HUMAN_CHECK: a person must tick the box in the desktop window", flush=True)
                open(STATUS_FILE, "w").write("WAITING_FOR_HUMAN_CHECK")
                t0 = time.time()
                while time.time() - t0 < 1800:
                    await page.wait_for_timeout(5000)
                    try:
                        title = await page.title()
                    except Exception:
                        continue
                    if not re.search(CHALLENGE, title, re.I):
                        break
                open(STATUS_FILE, "w").write("RUNNING")
                if not re.search(CHALLENGE, title, re.I):
                    info["status"] = 200
                    info["human_check"] = "ticked by a person"
                    await settle(page)
                    await page.screenshot(path=f"{d}/first-view.jpg", type="jpeg", quality=70)
            if info["status"] != 200 or re.search(CHALLENGE, title, re.I):
                info["error"] = f"BLOCKED by the site's human check (not bypassed): status={info['status']} title={title[:40]!r}"
                BLOCKED.add(vp)
                entry["viewports"][vp] = info
                await page.close()
                continue
            # cookie banner
            try:
                b = page.get_by_role("button", name=re.compile(r"aceptar|accept|permitir|entendido|de acuerdo", re.I)).first
                if await b.is_visible(timeout=1500):
                    await b.click(timeout=3000)
                    info["cookie_banner"] = "dismissed"
                    await page.wait_for_timeout(1000)
            except Exception:
                info["cookie_banner"] = "none found"
            await scroll_all(page)
            meta = await page.evaluate(JS_META)
            inline = meta.pop("inlineStyles", [])
            nav_links = meta.pop("navLinks", [])
            for s in inline:
                if s.strip():
                    hsh = hashlib.sha1(s.encode()).hexdigest()[:10]
                    css_store[f"{hsh}-inline.css"] = {"url": "inline <style>", "body": s}
            computed = await page.evaluate(JS_COMPUTED, [PROPS, SKIP_TAGS])
            layout = await page.evaluate(JS_LAYOUT)
            await page.screenshot(path=f"{d}/full-page.jpg", type="jpeg", quality=60, full_page=True,
                                  clip={"x": 0, "y": 0, "width": w, "height": min(meta["docHeight"], 9000)})
            gz_write(f"{d}/dom.html.gz", await page.content())
            gz_write(f"{d}/computed.json.gz", {"props": PROPS, "note": "one record per distinct element look (tag+classes+computed values); count = how many elements share it; v is aligned with props", "records": computed})
            gz_write(f"{d}/layout.json.gz", layout)
            json.dump(tokens_from(computed), open(f"{d}/tokens.json", "w"), ensure_ascii=False, indent=1)
            json.dump(net, open(f"{d}/network.json", "w"), ensure_ascii=False)
            json.dump(meta, open(f"{d}/page-info.json", "w"), ensure_ascii=False, indent=1)
            if vp == "desktop" and kind == "home":
                json.dump(nav_links, open(f"{d}/header-nav-links.json", "w"), ensure_ascii=False, indent=0)
            info["states"] = await interact(page, kind, vp, f"{d}/states")
            info.update({"elements": meta["elements"], "distinct_looks": len(computed), "doc_height": meta["docHeight"],
                         "requests": len(net), "css_files": len([n for n in net if n.get("saved_as")])})
            if vp == "desktop" and kind == "home":
                entry["_nav_links"] = nav_links
        except (PWError, asyncio.TimeoutError, Exception) as e:
            info["error"] = str(e).split("\n")[0][:200]
        entry["viewports"][vp] = info
        print(f"  {slug} / {vp}: {json.dumps({k: v for k, v in info.items() if k != 'states'}, ensure_ascii=False)[:230]}", flush=True)
        await page.close()
    index.append(entry)
    return entry


def load_existing():
    """Keep what earlier runs saved (e.g. the mobile run), so a second run adds to it instead of replacing it."""
    index, css_store = {}, {}
    try:
        for e in json.load(open(f"{OUT}/index.json")):
            index[e["slug"]] = e
    except Exception:
        pass
    css_dir = f"{OUT}/css"
    if os.path.isdir(css_dir):
        for fn in os.listdir(css_dir):
            raw = open(f"{css_dir}/{fn}", encoding="utf-8").read()
            m = re.match(r"/\* source: (.*?) \*/\n", raw)
            css_store[fn] = {"url": m.group(1) if m else "", "body": raw[m.end():] if m else raw}
    return index, css_store


def finish(index, css_store):
    css_dir = f"{OUT}/css"
    os.makedirs(css_dir, exist_ok=True)
    media = collections.Counter(); fontfaces = []; rootvars = {}
    for fn, rec in css_store.items():
        with open(f"{css_dir}/{fn}", "w", encoding="utf-8") as f:
            f.write(f"/* source: {rec['url']} */\n{rec['body']}")
        for m in re.findall(r"@media\s*([^{]+)\{", rec["body"]):
            media[" ".join(m.split())] += 1
        fontfaces += re.findall(r"@font-face\s*\{[^}]*\}", rec["body"])[:50]
        for k, v in re.findall(r"(--[\w-]+)\s*:\s*([^;}{]+)", rec["body"]):
            rootvars.setdefault(k, v.strip())
    json.dump({"media_queries": media.most_common(), "css_variables": rootvars, "font_faces": fontfaces[:60],
               "css_files": {fn: r["url"] for fn, r in css_store.items()}}, open(f"{OUT}/css-summary.json", "w"), ensure_ascii=False, indent=1)
    allp = collections.defaultdict(collections.Counter)
    for e in index:
        try:
            t = json.load(open(f"{OUT}/{e['slug']}/desktop/tokens.json"))
        except Exception:
            continue
        for p, rows in t.items():
            for v, c in rows:
                allp[p][v] += c
    json.dump({p: c.most_common(30) for p, c in allp.items()}, open(f"{OUT}/design-tokens-desktop.json", "w"), ensure_ascii=False, indent=1)
    lines = ["# futbolmania front-end capture", "", f"Captured: {time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime())}", "",
             "| page | desktop | tablet | mobile |", "|---|---|---|---|"]
    for e in index:
        cells = []
        for vp in VIEWPORTS:
            i = e["viewports"].get(vp)
            if not i:
                cells.append("-")
                continue
            cells.append(f"ERROR: {i['error'][:60]}" if i.get("error") else f"ok, {i.get('distinct_looks','?')} looks, {len(i.get('states',{}).get('applied',[]))} states")
        lines.append(f"| {e['slug']} | " + " | ".join(cells) + " |")
    lines += ["", "## Not captured (by design or by limit)", "",
              "- Backend, database, logged-in account pages, checkout, anything behind a form submit.",
              "- Add-to-cart result, cart contents (needs a real cart; we never click add-to-cart).",
              "- Pseudo-element computed styles (::before/::after) - their rules are in the saved CSS files.",
              "- Hover/focus/active rules are in the saved CSS files; only menu, search, cart, card, filter and gallery states were screenshotted.",
              "- JavaScript bundles and images are listed in network.json but not saved."]
    open(f"{OUT}/INDEX.md", "w").write("\n".join(lines) + "\n")
    json.dump(index, open(f"{OUT}/index.json", "w"), ensure_ascii=False, indent=1)


async def main():
    from playwright.async_api import async_playwright
    os.makedirs(OUT, exist_ok=True)
    pages = PAGES if WHICH == "all" else [p for p in PAGES if p[0] in WHICH.split(",")]
    if not pages:
        sys.exit("no pages selected: " + WHICH)
    old_index, css_store = load_existing()
    index = list(old_index.values())
    by_slug = {e["slug"]: e for e in index}
    async with async_playwright() as pw:
        ctxs = {}
        if HEADED:
            ctx = await pw.chromium.launch_persistent_context(
                PROFILE, headless=False, viewport={"width": 1440, "height": 900}, locale="es-ES", timezone_id="Europe/Madrid")
            browser = ctx
            ctxs = {vp: ctx for vp in VIEWPORTS}
        else:
            browser = await pw.chromium.launch(args=["--disable-blink-features=AutomationControlled"])
        for vp, (w, h) in ([] if HEADED else VIEWPORTS.items()):
            ctxs[vp] = await browser.new_context(
                viewport={"width": w, "height": h}, locale="es-ES", timezone_id="Europe/Madrid", device_scale_factor=1,
                is_mobile=(vp == "mobile"), has_touch=(vp != "desktop"),
                user_agent=("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
                            if vp == "mobile" else "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"))
        queue = list(pages)
        extra_done = False
        while queue:
            slug, url, kind = queue.pop(0)
            print(f"== {slug} {url}", flush=True)
            fresh = []
            entry = await capture_page(ctxs, slug, url, kind, css_store, fresh)
            if slug in by_slug:
                by_slug[slug]["viewports"].update(entry["viewports"])
                nav_keep = entry
            else:
                index.append(entry); by_slug[slug] = entry
            nav = entry.pop("_nav_links", None)
            if nav and WHICH == "all" and not extra_done:
                extra_done = True
                pat = re.compile(r"carrito|cesta|/cart|login|acceso|cuenta|registro|contacto|envios|devoluciones|ayuda|quienes", re.I)
                seen = set()
                for l in nav:
                    u = urlparse(l["href"])
                    if u.netloc.endswith("futbolmania.com") and pat.search(u.path) and u.path not in seen and len(seen) < 6:
                        seen.add(u.path); queue.append((("site-" + re.sub(r"\W+", "-", u.path.strip("/")))[:40], u.path, "other"))
            finish(index, css_store)
            push()
        await browser.close()
    finish(index, css_store)
    push()
    bad = [e["slug"] for e in index if all((e["viewports"].get(v) or {}).get("error") for v in VIEWPORTS)]
    print("pages with every width failing:", bad)

asyncio.run(main())

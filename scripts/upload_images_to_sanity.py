"""Download each product image with a headless browser (Playwright) and upload it to Sanity.
Then point the product file's links at Sanity. Resumable: a map old-url -> sanity-url is saved as it goes."""
import asyncio, glob, json, os, subprocess, sys, time, urllib.request, urllib.error

ROOT = os.environ.get("ROOT", ".")
PRODUCTS = f"{ROOT}/scrape-workspace/deliverables/products"
MAP = f"{ROOT}/scrape-workspace/structures/sanity-image-map.json"
FAILED = f"{ROOT}/scrape-workspace/structures/sanity-image-failed.json"
PROJ = json.load(open(f"{ROOT}/scrape-workspace/structures/sanity-project.json"))
TOKEN = os.environ["SANITY"]
COUNT = int(os.environ.get("COUNT", "10"))
DEADLINE = float(os.environ.get("DEADLINE_MIN", "340")) * 60
WORKERS = int(os.environ.get("WORKERS", "4"))
PUSH_EVERY = 300
UP = f"https://{PROJ['projectId']}.api.sanity.io/v2021-06-07/assets/images/{PROJ['dataset']}"
CUR = f"/images/{PROJ['projectId']}/"
started = time.time()


def links(p):
    seen, out = set(), []
    for u in [p.get("main_image"), p.get("thumbnail"), *(p.get("image_gallery") or []), *(p.get("image_links") or [])]:
        if isinstance(u, str) and u.startswith("http") and u not in seen:
            seen.add(u); out.append(u)
    return out


def save(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)


def sanity_upload(body, filename, ctype):
    req = urllib.request.Request(f"{UP}?filename={filename}", body,
                                 {"Authorization": f"Bearer {TOKEN}", "Content-Type": ctype}, method="POST")
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)["document"]["url"]


async def fetch_image(page, url):
    resp = await page.goto(url, wait_until="load", timeout=60000)
    if resp is None or resp.status != 200:
        raise RuntimeError(f"HTTP {resp.status if resp else 'none'}")
    ctype = (resp.headers.get("content-type") or "").split(";")[0]
    if not ctype.startswith("image/"):
        raise RuntimeError(f"not an image: {ctype}")
    body = await resp.body()
    if len(body) < 500:
        raise RuntimeError("image too small")
    return body, ctype


def push():
    subprocess.run("git config user.name github-actions; git config user.email actions@github.com; "
                   "git add -A scrape-workspace; git commit -qm 'chore: upload images to Sanity' && "
                   "(git push -q origin HEAD:main || (git pull -q --rebase origin main && git push -q origin HEAD:main))",
                   shell=True)


async def main():
    from playwright.async_api import async_playwright
    imap = json.load(open(MAP)) if os.path.exists(MAP) else {}
    failed = json.load(open(FAILED)) if os.path.exists(FAILED) else {}
    todo = []
    for f in sorted(glob.glob(f"{PRODUCTS}/*.json")):
        p = json.load(open(f, encoding="utf-8"))
        if any(u.startswith("http") and CUR not in u for u in links(p)):
            todo.append(f)
    print(f"{len(todo)} products still have futbolmania links; doing up to {COUNT}", flush=True)
    todo = todo[:COUNT]
    done_products = bad_images = new_uploads = 0
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(user_agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                                        "(KHTML, like Gecko) Chrome/120 Safari/537.36", locale="es-ES")
        pages = [await ctx.new_page() for _ in range(WORKERS)]
        try:
            await pages[0].goto("https://www.futbolmania.com/", wait_until="domcontentloaded", timeout=60000)
        except Exception as e:
            print("warm-up visit failed (continuing):", str(e)[:100], flush=True)
        async def worker(page, q):
            nonlocal bad_images, new_uploads
            while not q.empty() and time.time() - started < DEADLINE:
                u = q.get_nowait()
                name = u.split("/")[-1].split("?")[0] or "image.jpg"
                for attempt in range(3):
                    try:
                        body, ctype = await fetch_image(page, u)
                        imap[u] = await asyncio.to_thread(sanity_upload, body, name, ctype)
                        new_uploads += 1
                        break
                    except urllib.error.HTTPError as e:
                        if e.code in (401, 403):
                            print("Sanity refused the upload:", e.code, e.read(200), flush=True); os._exit(1)
                        err = f"sanity HTTP {e.code}"
                    except Exception as e:
                        err = str(e)[:120]
                    await asyncio.sleep(2 * (attempt + 1))
                else:
                    failed[u] = err; bad_images += 1
                    print("  FAILED", u[-70:], err, flush=True)

        for i in range(0, len(todo), 200):
            if time.time() - started > DEADLINE:
                print("time limit reached; run again to continue", flush=True); break
            chunk = todo[i:i + 200]
            q = asyncio.Queue()
            for u in {u for f in chunk for u in links(json.load(open(f, encoding="utf-8"))) if u not in imap}:
                q.put_nowait(u)
            await asyncio.gather(*(worker(pg, q) for pg in pages))
            for f in chunk:
                p = json.load(open(f, encoding="utf-8"))
                if not all(u in imap for u in links(p) if CUR not in u):
                    continue
                new = lambda u: imap.get(u, u)
                for k in ("main_image", "thumbnail"):
                    if p.get(k): p[k] = new(p[k])
                for k in ("image_gallery", "image_links"):
                    if p.get(k): p[k] = [new(u) for u in p[k]]
                open(f, "w", encoding="utf-8").write(json.dumps(p, ensure_ascii=False, indent=2))
                done_products += 1
            save(MAP, imap); save(FAILED, failed)
            print(f"  checkpoint: {done_products} products switched, {new_uploads} uploads, {bad_images} failed", flush=True)
            push()
        await browser.close()
    print(f"products switched to Sanity: {done_products} | new uploads: {new_uploads} | failed images: {bad_images}")
    push()

asyncio.run(main())

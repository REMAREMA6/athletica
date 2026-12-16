"""Step 1 of the new classification: give every product ONE of 11 categories.
One product per request. A reply is saved only if the category is exactly one of the 11.
Resumable: progress is kept in translation/categorize-done.json. Checkpoint pushes to main."""
import glob, json, os, re, subprocess, sys, time, urllib.error, urllib.request

ROOT = os.environ.get("ROOT", ".")
PRODUCTS = f"{ROOT}/scrape-workspace/deliverables/products"
DONE = f"{ROOT}/scrape-workspace/deliverables/translation/categorize-done.json"
FAILED = f"{ROOT}/scrape-workspace/deliverables/translation/categorize-failed.json"
KEY = os.environ["KILOGATE"]
MODEL = os.environ.get("MODEL", "recursive/flint-v1.1:free")
COUNT = int(os.environ.get("COUNT", "10"))
DEADLINE = float(os.environ.get("DEADLINE_MIN", "340")) * 60
URL = "https://ai-gateway.kilo.ai/api/v1/chat/completions"
CATS = ["Boots", "Multi-Stud Boots", "Indoor Shoes", "Jerseys", "Kits", "Socks", "Shin Guards", "Balls",
        "Goalkeeper Gloves", "Apparel", "Accessories"]
started = time.time()

PROMPT = """You sort ONE football-shop product into exactly ONE category.
Categories (use the exact name):
- Boots: football boots with studs for grass (FG, SG, AG, MG, HG) - adult, kids, women.
- Multi-Stud Boots: boots with many small studs for artificial turf / hard ground (TF, "turf", Spanish "multitaco").
- Indoor Shoes: futsal / indoor-court football shoes (IN, IC, "sala", "indoor").
- Jerseys: football shirts and jerseys (match, replica, training shirts, T-shirts, goalkeeper jerseys), also kids and women.
- Kits: a complete set sold together (shirt + shorts, often socks), kids/baby kits, "equipación" sets.
- Socks: football socks, grip socks, "medias", "calcetines".
- Shin Guards: shin pads / "espinilleras" and shin-guard sleeves.
- Balls: footballs, futsal balls, mini balls, training balls.
- Goalkeeper Gloves: goalkeeper gloves (adult or kids).
- Apparel: other clothing - shorts, trousers, tracksuits, sweatshirts, hoodies, jackets, polos, tights, base layers, windbreakers, gilets, underwear.
- Accessories: everything else - bags, backpacks, bottles, caps/hats, laces, tape, glove wash, sandals/flip-flops/casual shoes, towels, pumps, scarves, armbands, key rings, etc.
Use the product name, brand, the Spanish slug and the Spanish shop section (the strongest clues). "old_category" is often WRONG: use it only as a weak hint.
Reply with ONLY this JSON: {"category": "<one exact category name>"}"""


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def ask(item):
    body = json.dumps({"model": MODEL, "temperature": 0, "max_tokens": 3000, "messages": [
        {"role": "system", "content": PROMPT}, {"role": "user", "content": json.dumps(item, ensure_ascii=False)}]}).encode()
    req = urllib.request.Request(URL, body, {"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=180) as r:
        reply = json.load(r)
    content = reply["choices"][0]["message"].get("content")
    if not isinstance(content, str) or not content.strip():
        raise ValueError("empty reply")
    text = content.strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text)
    out = json.loads(text)
    if not isinstance(out, dict) or out.get("category") not in CATS:
        raise ValueError(f"not a valid category: {str(out)[:80]}")
    return out["category"]


def classify(item):
    bad = busy = 0
    while bad < 4 and busy < 8:
        try:
            return ask(item)
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 402, 403, 404):
                print("FATAL", e.code, e.read(200), flush=True); os._exit(1)
            print('    busy: HTTP', e.code, flush=True); busy += 1; time.sleep(min(300, 15 * 2 ** busy))
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            print('    busy:', str(e)[:80], flush=True); busy += 1; time.sleep(min(300, 15 * 2 ** busy))
        except (ValueError, KeyError, IndexError, TypeError, AttributeError) as e:
            bad += 1; print('    bad reply:', str(e)[:100], flush=True)
    return None


def push():
    subprocess.run("git config user.name github-actions; git config user.email actions@github.com; git add -A scrape-workspace; "
                   "git commit -qm 'chore: categorize products' && (git push -q origin HEAD:main || "
                   "(git pull -q --rebase origin main && git push -q origin HEAD:main))", shell=True)


done = set(json.load(open(DONE))) if os.path.exists(DONE) else set()
failed = set(json.load(open(FAILED))) if os.path.exists(FAILED) else set()
files = [f for f in sorted(glob.glob(f"{PRODUCTS}/*.json")) if os.path.basename(f) not in done]
print(f"{len(files)} products left; doing up to {COUNT}", flush=True)
n = changed = in_row = 0
from concurrent.futures import ThreadPoolExecutor
WORKERS = int(os.environ.get("WORKERS", "4"))


def make_item(f):
    p = json.load(open(f, encoding="utf-8"))
    src = p.get("source") or {}
    item = {"brand": p.get("brand"), "name": p.get("name"), "slug": p.get("slug"),
            "spanish_shop_section": src.get("category"), "menu": sorted({m.get("root") for m in src.get("menu") or [] if m.get("root")}),
            "old_category": p.get("category") or None, "audience": p.get("audience")}
    return p, item


stop = False
todo = files[:COUNT]
with ThreadPoolExecutor(WORKERS) as pool:
    for i in range(0, len(todo), WORKERS * 5):
        if stop or time.time() - started > DEADLINE:
            print("time limit reached; run again to continue", flush=True); break
        batch = todo[i:i + WORKERS * 5]
        loaded = [make_item(f) for f in batch]
        t0 = time.time()
        cats = list(pool.map(lambda pi: classify(pi[1]), loaded))
        for f, (p, item), cat in zip(batch, loaded, cats):
            name = os.path.basename(f)
            print(f"  {name}: {item['name'][:45]!r} old={item['old_category']} -> {cat}", flush=True)
            if cat is None:
                failed.add(name); in_row += 1; print("  SKIPPED", name, flush=True)
                if in_row >= 8:
                    print("8 failed in a row; stopping", flush=True); stop = True; break
                continue
            in_row = 0
            if p.get("category") != cat:
                changed += 1
            p["category"] = cat; p["category_slug"] = slugify(cat)
            p.setdefault("classification", {})["category"] = slugify(cat)
            open(f, "w", encoding="utf-8").write(json.dumps(p, ensure_ascii=False, indent=2))
            done.add(name); failed.discard(name); n += 1
            if n % 25 == 0:
                json.dump(sorted(done), open(DONE, "w")); json.dump(sorted(failed), open(FAILED, "w"))
            if n % 200 == 0:
                push(); print(f"  checkpoint: {n} done, {changed} changed category", flush=True)
json.dump(sorted(done), open(DONE, "w")); json.dump(sorted(failed), open(FAILED, "w"))
print(f"done {n} | category changed on {changed} | skipped {len(failed)}")
push()

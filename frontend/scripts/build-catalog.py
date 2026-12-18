"""Builds the store data from the product files.
Output: data/catalog.json (list cards) and data/p/<id>.json (product pages)."""
import glob, json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "scrape-workspace", "deliverables", "products")
OUT = os.path.join(ROOT, "frontend", "data")
PFX = "https://cdn.sanity.io/images/p9x9qtoy/production/"
CATS = ["boots","multi-stud-boots","indoor-shoes","jerseys","kits","socks","shin-guards","balls","goalkeeper-gloves","apparel","accessories"]
NAME2SLUG = {"Boots":"boots","Multi-Stud Boots":"multi-stud-boots","Indoor Shoes":"indoor-shoes","Jerseys":"jerseys","Kits":"kits","Socks":"socks","Shin Guards":"shin-guards","Balls":"balls","Goalkeeper Gloves":"goalkeeper-gloves","Apparel":"apparel","Clothing":"apparel","Accessories":"accessories"}
COLORS = ["white","black","red","blue","green","yellow","orange","pink","purple","grey","gray","silver","gold","brown","navy","beige","multicolor"]
def img(u):
    if not u: return ""
    return u[len(PFX):] if u.startswith(PFX) else u
def colour(c):
    c = (c or "").lower()
    for k in COLORS:
        if k in c: return "grey" if k=="gray" else k
    return ""
os.makedirs(os.path.join(OUT,"items"), exist_ok=True)
cat, left, seen = [], 0, set()
from collections import Counter
files = sorted(glob.glob(os.path.join(SRC,"*.json")))
cnt = Counter(json.load(open(f, encoding="utf-8"))["slug"] for f in files)
for f in files:
    d = json.load(open(f, encoding="utf-8"))
    if cnt[d["slug"]] > 1:
        d["slug"] = d["slug"] + "-" + re.sub(r"[^a-z0-9]+","-",str(d["id"]).lower()).strip("-")
    slug = NAME2SLUG.get(d.get("category") or "") or NAME2SLUG.get((d.get("category") or "").title()) or (d["classification"].get("category") or "")
    slug = {"clothing":"apparel"}.get(slug, slug)
    if slug not in CATS:
        left += 1; slug = ""
    pid = d["id"]
    if d["slug"] in seen: continue
    seen.add(d["slug"])
    main = img(d.get("main_image"))
    if not main: continue
    ds = d.get("description") or {}
    cat.append({"i":pid,"s":d["slug"],"n":d["name"],"b":d.get("brand") or "","c":slug,"a":"k" if d.get("audience")=="kids" else "a",
                "g":d.get("gender") or "","k":colour(d.get("color")),"cl":d.get("color") or "","m":main,"t":d.get("traction") or "","st":ds.get("subtitle") or "",
                "pm":(d.get("classification") or {}).get("product_model") or "",
                "r":(d.get("classification") or {}).get("root_model") or "","sm":(d.get("classification") or {}).get("submodel") or ""})
    gal = [img(u) for u in (d.get("image_gallery") or []) if u]
    if main in gal: gal.remove(main)
    json.dump({"i":pid,"s":d["slug"],"n":d["name"],"b":d.get("brand") or "","c":slug,"a":"k" if d.get("audience")=="kids" else "a",
               "g":d.get("gender") or "","cl":d.get("color") or "","m":main,"gal":[main]+gal[:11],"tr":d.get("traction") or "",
               "st":ds.get("subtitle") or "","tg":ds.get("tagline") or "","in":ds.get("intro") or "","co":ds.get("collection") or "",
               "kb":ds.get("key_benefits") or [],"td":ds.get("technical_details") or {},"pm":(d.get("classification") or {}).get("product_model") or "",
               "pr":(d.get("price") or {}).get("current") or 0,"sz":d.get("sizes") or []},
              open(os.path.join(OUT,"items",f"{d['slug']}.json"),"w",encoding="utf-8"), ensure_ascii=False, separators=(",",":"))
json.dump(cat, open(os.path.join(OUT,"catalog.json"),"w",encoding="utf-8"), ensure_ascii=False, separators=(",",":"))
print("products", len(cat), "no category yet", sum(1 for c in cat if not c["c"]), "uncategorised before fallback", left)

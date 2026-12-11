#!/usr/bin/env python3
"""Translate product files that still contain Spanish, ONE product per request.

Safe to stop and run again: every finished product is saved and marked done,
and the next run continues with the products that are not done yet.
"""
import difflib, glob, json, os, re, subprocess, sys, time, urllib.error, urllib.request

WS = "scrape-workspace"
PRODUCTS = f"{WS}/deliverables/products"
TRANS = f"{WS}/deliverables/translation"
MODE = os.environ.get("MODE", "translate")  # translate | cleanup | rewrite | describe
SUFFIX = "" if MODE == "translate" else f"-{MODE}"
REVIEWED = f"{TRANS}/translation{SUFFIX}-reviewed.json"
FAILED = f"{TRANS}/translation{SUFFIX}-failed.json"
CACHE = f"{WS}/structures/translation-cache.json"
URL = os.environ.get("KILO_URL", "https://ai-gateway.kilo.ai/api/v1/chat/completions")
CHECKPOINT_EVERY = 20

WORDS = (r"\b(botas?|fútbol|futbol|césped|cesped|blanc[oa]s?|negr[oa]s?|"
         r"roj[oa]s?|azul(?:es)?|verdes?|amarill[oa]s?|naranjas?|rosas?|morad[oa]s?|"
         r"grises?|marron(?:es)?|jugadores?|unidad|espuma|tejido|suela|ajuste|"
         r"colección|coleccion|medias?|calcetines?|camiseta|camisetas|equipación|"
         r"equipacion|pantalón|pantalon|sudadera|chaqueta|gorra|guantes|portero|"
         r"balón|balon|espinilleras|niño|niña|mujer|hombre|entrenamiento|manga larga)\b")
SPANISH_WORD = re.compile(WORDS.replace("medias?", "medias"), re.IGNORECASE)  # used to check replies
SPANISH = re.compile(r"[áéíóúñ¿¡]|" + WORDS, re.IGNORECASE)           # used to find products

# Stronger detector: counts common Spanish function words, so whole Spanish sentences are caught
# even when none of the product words above appear.
ES_WORDS = set("el la los las del con para que una un por se su sus al más muy sin como tu te lo unos unas "
               "este esta estos estas diseño ajuste tejido cómodo comodidad rendimiento escudo sobre pecho "
               "donde cada también tiene está son ser".split())
ES_WEAK = {"de", "en", "es"}  # also common in English names, count half
EN_WORDS = set("the and of with for is to in your you a an this that it on at by from its are be all up".split())


def looks_spanish(text):
    if not isinstance(text, str) or len(text) < 12:
        return False
    toks = re.findall(r"[a-záéíóúñü]+", text.lower())
    es = sum(w in ES_WORDS for w in toks) + 0.5 * sum(w in ES_WEAK for w in toks)
    en = sum(w in EN_WORDS for w in toks)
    return es >= 3 and es > en * 1.5


KEYS = ["name", "color", "description.subtitle", "description.tagline",
        "description.intro", "description.collection", "description.key_benefits",
        "classification.root_model", "classification.submodel",
        "classification.product_model"]

PROMPT = """You rewrite ONE football shop product from Spanish into well-written English, the way a good football shop copywriter would write it. The text must read as if it was written in English in the first place: fluent, natural, clear. Never translate word for word; if a literal translation sounds odd, rewrite the sentence so it sounds right in English while keeping the same meaning.
Rules:
- Keep brand, model, team, league and player names, SKUs and technology names unchanged (Real Madrid, Bernabéu, El Clásico, Predator, Nitro, AEROREADY ...).
- Use the shop's words: Jersey (not T-shirt), Kit (not equipment), Boots, Indoor Shoes, Shin Guards, Goalkeeper Gloves, Socks, Kids, Women, Men, Training, Long Sleeve.
- Colours in English, capitalised: White, Black, Red, Blue ...
- Do not translate word for word. Keep the meaning, tone and details (colours, technologies, years).
- If a value is half Spanish or badly machine-translated, rewrite the whole value into clean English. Fix broken club names (for example "Real Betis Balopí" is "Real Betis Balompié").
- If a value is already good English and only a proper name triggered the flag, return it unchanged.
- Do not invent facts. If the Spanish does not say it, the English must not.
- A list must come back with the same number of items in the same order.
The user message is a JSON object: {"brand":..., "category":..., "fields": {...}}.
Reply with ONLY a JSON object that has exactly the same field names as "fields", with the English values. No explanation, no markdown."""


# --- clean-up mode: mistakes the old translation script left that look like English ---
CLUBS = r"(Madrid|Betis|Sociedad|Valladolid|Zaragoza|Oviedo|Mallorca|Racing|Murcia|Union|Unión)"
CLEAN_ALWAYS = re.compile(
    r"\bRoyal " + CLUBS + r"\b|\bstockings?\b|\bsweaters?\b|NUNCE|LEAVES TO BELIEVE", re.IGNORECASE)
CLEAN_ATLETICO = re.compile(r"\bAthletic\b(?!\s+(fit|fitting|cut|cutting|adjustment|style|look|feel|performance|build)\b)")  # only wrong when the club is Atlético


SRC_KEY = {"description.subtitle": "subtitle", "description.tagline": "tagline",
           "description.intro": "intro", "description.collection": "collection"}


def spanish_for(p, key, i=None):
    """The Spanish original for this field (or list item), or None if there is none."""
    src = p.get("source") or {}
    if key == "description.key_benefits":
        kb, mine = src.get("key_benefits") or [], get(p, key) or []
        return kb[i] if i is not None and len(kb) == len(mine) else " ".join(kb) or None
    return src.get(SRC_KEY.get(key, ""))


def club_in_spanish(text):
    """Atlético the club is written with a capital A; the adjective 'atlético' is not."""
    return bool(text and re.search(r"Atl[eé]tico", text))


def needs_cleanup(text, p, key=None, i=None):
    if CLEAN_ALWAYS.search(text):
        return True
    if not CLEAN_ATLETICO.search(text):
        return False
    src = spanish_for(p, key, i)
    if src is None:  # name / classification fields have no Spanish copy: use the whole product
        slug = p.get("slug") or ""
        return "atletico" in slug and club_in_spanish(json.dumps(p.get("source") or {}, ensure_ascii=False)) or "atletico" in slug and not p.get("source")
    return club_in_spanish(src)


def flagged_cleanup(p):
    out = {}
    for key in KEYS:
        v = get(p, key)
        items = v if isinstance(v, list) else [v]
        if any(isinstance(x, str) and needs_cleanup(x, p, key, i) for i, x in enumerate(items)):
            out[key] = v
    return out


CLEAN_PROMPT = """You fix mistakes in ONE football shop product that was translated from Spanish to English by an old, careless script.
You get the English text with the mistakes, and the Spanish original so you can see what was meant.
Fix ONLY the mistakes. Keep everything else exactly as written, word for word.
Known mistakes:
- "Athletic" where the club is Atlético de Madrid -> "Atlético" (or "Atlético de Madrid" if the text already says "de Madrid").
- "Royal Madrid", "Royal Betis", "Royal Sociedad" and other "Royal" clubs -> "Real ...". (Royal Blue as a colour is correct and stays.)
- "stockings" -> "socks".
- "sweater" -> check the Spanish: "sudadera" is Sweatshirt, "camiseta" is Jersey.
- Garbled club mottos: fix them using the Spanish ("Nunca dejes de creer" -> "Never stop believing").
Keep names with accents (Atlético, Balompié, Bernabéu). Do not invent facts. A list must keep the same number of items in the same order.
The user message is a JSON object: {"brand":..., "category":..., "slug":..., "spanish_original":{...}, "fields": {...}}.
Reply with ONLY a JSON object with exactly the same field names as "fields", with the corrected English values. No explanation, no markdown."""


# --- rewrite mode: write fresh English from the Spanish original, for every product that has text ---
REWRITE_KEYS = ["name", "color", "description.subtitle", "description.tagline", "description.intro",
                "description.collection", "description.key_benefits"]


def rewrite_fields(p):
    d = p.get("description") or {}
    if not (d.get("intro") or d.get("subtitle")):
        return {}
    out = {}
    for key in REWRITE_KEYS:
        v = get(p, key)
        if (isinstance(v, str) and v.strip()) or (isinstance(v, list) and v):
            out[key] = v
    return out


REWRITE_PROMPT = """You write the product page text for ONE football shop product, in excellent English.
You are given "spanish_original" (the real source text) and "fields" (the current English, which is POOR: literal and clunky).
Write every field fresh from the Spanish original. Do NOT polish or copy the current English. If there is no Spanish original for a field, rewrite the current English so it reads naturally.
Quality rules:
- It must read as if a good English football shop copywriter wrote it: fluent, natural, clear, with the same tone and details (colours, technologies, years).
- Never translate word for word. "Ajuste" is "fit", "equipación" is "kit", and so on. Avoid awkward phrasing like "Functional adjustment" or "Thought for those who...".
- Keep brand, model, team, league and player names, SKUs and technology names unchanged, with their accents (Atlético, Bernabéu, Balompié). The club is Atlético de Madrid, never "Athletic" and never "Royal Madrid" (it is Real Madrid).
- Use the shop's words: Jersey, Kit, Boots, Indoor Shoes, Shin Guards, Goalkeeper Gloves, Socks, Kids, Women, Men, Training, Long Sleeve.
- Colours in English. Capitalise a colour only in the colour field and in the subtitle after the " - "; inside sentences write it in lowercase ("black football boots").
- Key benefits keep the form "Heading: one clear sentence." with the heading in sentence case (only the first word capitalised, like "Club identity"), and the same number of items, same order, as the current list.
- Do not invent facts. If the Spanish does not say it, the English must not.
The user message is a JSON object: {"brand":..., "category":..., "slug":..., "spanish_original":{...}, "fields":{...}}.
Reply with ONLY a JSON object with exactly the same field names as "fields". No explanation, no markdown."""


# --- describe mode: products with NO text. Read the original product page, then write from its facts only ---
DESCRIBE_FIELDS = {"name": "", "description.subtitle": "", "description.tagline": "", "description.intro": "",
                   "description.key_benefits": []}

DESCRIBE_PROMPT = """You write short product page text for ONE football shop product in excellent English.
You only know: brand, category, audience, gender, name, model, colour and a few details. Nothing else about the product is known.
Use ONLY those facts. NEVER invent features, materials, technologies, fit, performance or claims.
What you may say: what the product is (jersey, ball, boots...), the brand, the team/season if it is in the name, the colour, who it is for, and the official/replica nature ONLY if the name says so (e.g. "Match" = match version).
Reply with ONLY this JSON, no markdown:
{"name": "...", "subtitle": "...", "tagline": "...", "intro": "...", "key_benefits": []}
- name: the current name in clean English. Keep brand, team, player names and model codes. Translate only Spanish words (country names: Francia -> France, Holanda -> Netherlands, etc.). Same name if already English.
- subtitle: e.g. "Puma Girona casual jersey - blue"
- tagline: one short, plain line. No hype claims.
- intro: 1 to 2 plain sentences using only the known facts.
- key_benefits: always an empty list [].
Shop words: Jersey, Kit, Boots, Indoor Shoes, Shin Guards, Goalkeeper Gloves, Socks, Kids, Women, Men, Training, Long Sleeve. Colours in English."""


class Insufficient(Exception):
    pass


def page_text(url):
    base = os.environ.get("PAGE_BASE")
    if base:
        url = re.sub(r"^https?://[^/]+", base, url)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; AthleticaBot/1.0)",
                                               "Accept-Language": "es"})
    with urllib.request.urlopen(req, timeout=60) as r:
        html_ = r.read().decode("utf-8", "replace")
    import html as htmllib
    parts = []
    for m_ in re.finditer(r'<script[^>]+ld\+json[^>]*>(.*?)</script>', html_, re.S | re.I):
        try:
            data = json.loads(m_.group(1))
        except ValueError:
            continue
        for obj in (data if isinstance(data, list) else [data]):
            if isinstance(obj, dict) and obj.get("description"):
                parts.append("Description: " + str(obj["description"]))
    for m_ in re.finditer(r'<meta[^>]+(?:name|property)=["\'](?:og:)?description["\'][^>]+content=["\']([^"\']+)', html_, re.I):
        parts.append("Meta: " + htmllib.unescape(m_.group(1)))
    body = re.sub(r"(?is)<(script|style|noscript|svg|nav|footer|header|form)\b.*?</\1>", " ", html_)
    text = htmllib.unescape(re.sub(r"<[^>]+>", " ", body))
    parts.append(re.sub(r"\s+", " ", text)[:5000])
    return "\n".join(parts)[:8000]


def check_describe(out):
    if isinstance(out, dict) and out.get("insufficient") is True:
        raise Insufficient("the page has no real facts about this product")
    want = {"name", "subtitle", "tagline", "intro", "key_benefits"}
    if not isinstance(out, dict) or set(out) != want:
        raise BadReply("wrong field names")
    for k in ("name", "subtitle", "tagline", "intro"):
        if not (isinstance(out[k], str) and out[k].strip()):
            raise BadReply(f"{k}: empty")
    kb = out["key_benefits"]
    if kb != []:
        raise BadReply("key_benefits must be empty (no facts to support them)")
    if len(out["intro"]) < 40:
        raise BadReply("intro too short")
    for k in want:
        for t in strings(out[k]):
            if SPANISH_WORD.search(strip_names(t)) or re.search(r"[¿¡]", t) or looks_spanish(t):
                raise BadReply(f"{k}: still has Spanish: {t[:60]!r}")


# Proper names that contain Spanish/Catalan words but are correct in English text
ALLOWED_NAMES = ["La Roja", "Federació Catalana de Futbol", "Los Blancos", "Los Rojiblancos"]


def strip_names(text):
    for n in ALLOWED_NAMES:
        text = text.replace(n, "")
    return text


class BadReply(Exception):
    pass


class Fatal(Exception):
    pass


def load(path, default=None):
    if default is not None and not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save(path, data, indent):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=indent)
    os.replace(tmp, path)


def get(p, key):
    a, _, b = key.partition(".")
    return (p.get(a) or {}).get(b) if b else p.get(a)


def put(p, key, value):
    a, _, b = key.partition(".")
    if b:
        p.setdefault(a, {})[b] = value
    else:
        p[a] = value


def find_fields(p):
    if MODE == "cleanup":
        return flagged_cleanup(p)
    if MODE == "rewrite":
        return rewrite_fields(p)
    if MODE == "describe":
        d = p.get("description") or {}
        return {} if (d.get("intro") or d.get("subtitle")) else dict(DESCRIBE_FIELDS)
    return flagged(p)


def flagged(p):
    out = {}
    for key in KEYS:
        v = get(p, key)
        items = v if isinstance(v, list) else [v]
        if any(isinstance(s, str) and (SPANISH.search(s) or (not key.startswith("classification") and looks_spanish(s)))
               for s in items):
            out[key] = v
    return out


def strings(v):
    return v if isinstance(v, list) else [v]


def ask(item, key, model):
    body = json.dumps({"model": model, "temperature": 0.2, "max_tokens": 12000, "messages": [
        {"role": "system", "content": {"cleanup": CLEAN_PROMPT, "rewrite": REWRITE_PROMPT, "describe": DESCRIBE_PROMPT}.get(MODE, PROMPT)},
        {"role": "user", "content": json.dumps(item, ensure_ascii=False)}]}).encode()
    req = urllib.request.Request(URL, body, {
        "Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        reply = json.load(r)
    try:
        choice = reply["choices"][0]
        if choice.get("finish_reason") == "length":
            raise BadReply("reply was cut off")
        text = choice["message"]["content"].strip()
        text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text)
        return json.loads(text)
    except (KeyError, IndexError, TypeError, AttributeError, ValueError):
        raise BadReply("reply was not valid JSON")


def check(fields, out, product=None):
    """Raise BadReply unless the reply is safe to save."""
    if MODE == "describe":
        return check_describe(out)
    if not isinstance(out, dict) or set(out) != set(fields):
        raise BadReply("wrong field names")
    for k, old in fields.items():
        new = out[k]
        if isinstance(old, list):
            if not (isinstance(new, list) and len(new) == len(old)):
                raise BadReply(f"{k}: list must keep {len(old)} items")
        old_s, new_s = strings(old), strings(new)
        for idx, n in enumerate(new_s):
            if not (isinstance(n, str) and n.strip()):
                raise BadReply(f"{k}: empty or not text")
            if SPANISH_WORD.search(strip_names(n)) or re.search(r"[¿¡]", n) or looks_spanish(n):
                raise BadReply(f"{k}: still has Spanish: {n[:60]!r}")
            if MODE == "cleanup" and product is not None and needs_cleanup(n, product, k, idx):
                raise BadReply(f"{k}: mistake still there: {n[:60]!r}")
        if MODE == "cleanup":  # fix only the mistakes: the text must stay close to the old text
            for o, n in zip(old_s, new_s):
                if difflib.SequenceMatcher(None, o, n).ratio() < 0.6:
                    raise BadReply(f"{k}: changed too much")


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True)


def checkpoint(message):
    """Commit and push saved work to the work branch (if one is set)."""
    branch = os.environ.get("CHECKPOINT_BRANCH")
    if not branch:
        return
    git("add", WS)
    if git("diff", "--cached", "--quiet").returncode == 0:
        return
    git("commit", "-m", message)
    for _ in range(3):
        r = git("push", "origin", f"HEAD:{branch}")
        if r.returncode == 0:
            print("checkpoint pushed", flush=True)
            return
        # someone else pushed to the branch meanwhile: put our commits on top of theirs
        git("fetch", "--depth=50", "origin", branch)
        if git("rebase", f"origin/{branch}").returncode != 0:
            git("rebase", "--abort")
            break
        time.sleep(3)
    print("WARNING: checkpoint push failed: " + r.stderr[-200:], flush=True)


def normalize(fields, out):
    """Accept harmless differences in the reply shape: fields nested one level down, short names
    ("intro" for "description.intro"), extra fields, or a missing name/colour (keep the old one)."""
    if not isinstance(out, dict) or not fields:
        return out
    if len(out) == 1 and isinstance(next(iter(out.values())), dict):
        out = next(iter(out.values()))
    fixed = {}
    for k in fields:
        for cand in (k, k.split(".")[-1]):
            if cand in out:
                fixed[k] = out[cand]
                break
    for k in ("name", "color"):
        if k in fields and k not in fixed:
            fixed[k] = fields[k]
    return fixed


def translate_one(item, key, model, wait, product=None):
    """Returns the checked reply, or raises BadReply. Raises Fatal for errors that retrying cannot fix.

    Bad replies get 4 tries. A busy provider (429 / 5xx / network) gets up to 8 tries,
    waiting longer each time (up to 5 minutes), because it is not the product's fault.
    """
    reason, bad, busy = "unknown", 0, 0
    while bad < 4 and busy < 8:
        try:
            out = ask(item, key, model)
            if MODE != "describe":
                out = normalize(item.get("fields"), out)
            check(item.get("fields"), out, product)
            return out
        except urllib.error.HTTPError as e:
            reason = f"HTTP {e.code}: {e.read(300).decode(errors='replace')}"
            if e.code in (400, 401, 402, 403, 404):
                raise Fatal(reason)
            busy += 1
            delay = min(wait * 6 * busy, 300)
        except OSError as e:
            reason = str(e)
            busy += 1
            delay = min(wait * 6 * busy, 300)
        except Insufficient:
            raise
        except (BadReply, ValueError) as e:
            reason = str(e)
            bad += 1
            delay = wait * bad
        print(f"  try failed (bad={bad}, busy={busy}): {reason[:150]}", flush=True)
        time.sleep(delay)
    raise BadReply(reason)


def main():
    started = time.time()
    key = os.environ.get("KILOGATE", "").strip()
    if not key:
        sys.exit("The KILOGATE secret is empty or missing.")
    count = os.environ.get("COUNT", "").strip()
    if not count.isdigit() or int(count) < 1:
        sys.exit("Count must be a whole number above 0.")
    model = os.environ["MODEL"].strip()
    wait = float(os.environ.get("RETRY_WAIT", "10"))
    deadline = float(os.environ.get("DEADLINE_MIN", "340")) * 60

    reviewed = set(load(REVIEWED, []))
    failed_before = set(load(FAILED, []))
    cache = load(CACHE, {})

    todo = []
    for path in sorted(glob.glob(f"{PRODUCTS}/*.json")):
        name = os.path.basename(path)
        if name not in reviewed:
            fields = find_fields(load(path))
            if fields:
                todo.append(name)
    total = len(todo)
    # products that failed before go last, so one bad product never blocks the rest
    todo.sort(key=lambda n: n in failed_before)
    todo = todo[:int(count)]
    print(f"{total} products remaining; doing up to {len(todo)}, one at a time", flush=True)

    done, skipped, in_row, stop = 0, [], 0, ""
    for n, name in enumerate(todo, 1):
        if time.time() - started > deadline:
            stop = "time limit reached. Run again to continue where this stopped."
            break
        path = f"{PRODUCTS}/{name}"
        p = load(path)
        fields = find_fields(p)
        if not fields:
            reviewed.add(name)
            continue
        item = {"brand": p.get("brand"), "category": p.get("category"), "fields": fields}
        if MODE == "describe":
            d_ = p.get("description") or {}
            tech = {k: v for k, v in (d_.get("technical_details") or {}).items() if v}
            item = {"brand": p.get("brand"), "category": p.get("category"), "audience": p.get("audience"),
                    "gender": p.get("gender"), "name": p.get("name"), "model": p.get("model"),
                    "color": p.get("color"), "details": tech}
            url = (p.get("source") or {}).get("url") if os.environ.get("DESCRIBE_PAGE") == "1" else None
            try:
                if url:
                    item["page_text"] = page_text(url)
            except (OSError, ValueError) as e:
                print(f"  SKIPPED: could not read the page: {e}", flush=True)
                skipped.append(name); failed_before.add(name); save(FAILED, sorted(failed_before), 1); in_row += 1
                if in_row >= 5:
                    stop = "5 products failed in a row"; break
                continue
            if url:
                print(f"  page text: {len(item['page_text'])} characters", flush=True)
        if MODE in ("cleanup", "rewrite"):
            src = p.get("source") or {}
            item["slug"] = p.get("slug")
            item["spanish_original"] = {k: src[k] for k in ("subtitle", "tagline", "intro", "collection", "key_benefits") if src.get(k)}
        print(f"[{n}/{len(todo)}] {name}", flush=True)
        try:
            out = translate_one(item, key, model, wait, p)
        except Fatal as e:
            stop = f"stopped, retrying will not help: {e}"
            break
        except Insufficient as e:
            print(f"  SKIPPED: {e}", flush=True)
            skipped.append(name)
            failed_before.add(name)
            save(FAILED, sorted(failed_before), 1)
            continue
        except BadReply as e:
            print(f"  SKIPPED: {e}", flush=True)
            skipped.append(name)
            failed_before.add(name)
            save(FAILED, sorted(failed_before), 1)
            in_row += 1
            if in_row >= 5:
                stop = "5 products failed in a row"
                break
            continue
        in_row = 0
        if MODE == "describe":
            out = {(k if k == "name" else "description." + k): v for k, v in out.items()}
        for k, old in fields.items():
            new = out[k]
            if new != old:
                pairs = zip(old, new) if isinstance(old, list) else [(old, new)]
                if MODE == "translate":
                    cache.update({o: nw for o, nw in pairs if o != nw})
                put(p, k, new)
        save(path, p, 2)
        reviewed.add(name)
        failed_before.discard(name)
        done += 1
        if MODE == "translate":
            save(CACHE, cache, None)
        save(REVIEWED, sorted(reviewed), 1)
        save(FAILED, sorted(failed_before), 1)
        if done % CHECKPOINT_EVERY == 0:
            checkpoint(f"chore: translate products ({done} so far)")

    checkpoint(f"chore: translate products ({done} this run)")
    summary = (f"[{MODE}] Fixed: {done}. Skipped (will retry next run): {len(skipped)}. "
               f"Still remaining: {total - done}.")
    if skipped:
        summary += "\nSkipped files: " + ", ".join(skipped)
    if stop:
        summary += f"\nStopped early: {stop}"
    print(summary)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(summary + "\n\n")
    if stop and "time limit" not in stop:
        sys.exit(1)


if __name__ == "__main__":
    main()

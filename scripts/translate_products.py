#!/usr/bin/env python3
"""Translate product files that still contain Spanish, using Kilo Gateway."""
import glob, json, os, re, sys, time, urllib.error, urllib.request

WS = "scrape-workspace"
PRODUCTS = f"{WS}/deliverables/products"
REVIEWED = f"{WS}/deliverables/translation/translation-reviewed.json"
CACHE = f"{WS}/structures/translation-cache.json"
URL = os.environ.get("KILO_URL", "https://ai-gateway.kilo.ai/api/v1/chat/completions")
GROUP = 10

SPANISH = re.compile(
    r"[áéíóúñ¿¡]|\b(botas?|fútbol|futbol|césped|cesped|blanc[oa]s?|negr[oa]s?|"
    r"roj[oa]s?|azul(?:es)?|verdes?|amarill[oa]s?|naranjas?|rosas?|morad[oa]s?|"
    r"grises?|marron(?:es)?|jugadores?|unidad|espuma|tejido|suela|ajuste|"
    r"colección|coleccion|medias?|calcetines?|camiseta|camisetas|equipación|"
    r"equipacion|pantalón|pantalon|sudadera|chaqueta|gorra|guantes|portero|"
    r"balón|balon|espinilleras|niño|niña|mujer|hombre|entrenamiento|manga larga)\b",
    re.IGNORECASE)

KEYS = ["name", "color", "description.subtitle", "description.tagline",
        "description.intro", "description.collection", "description.key_benefits",
        "classification.root_model", "classification.submodel",
        "classification.product_model"]

PROMPT = """You translate football shop product data from Spanish to natural British/international shop English.
Rules:
- Keep brand, model, team, league and player names, SKUs and technology names unchanged.
- Use: Jersey, Kit, Boots, Indoor Shoes, Shin Guards, Goalkeeper Gloves, Socks, Kids, Women, Men, Training, Long Sleeve.
- Colours in English, capitalised.
- Rewrite half-Spanish or badly machine-translated text into clean English. "Real Betis Balompié" is a club name.
- If a value is already good English, return it unchanged.
- Do not invent facts.
Reply with ONLY a JSON object with exactly the same file names, field names and list lengths as the input."""

class BadReply(Exception):
    pass

def load(path, default=None):
    if default is not None and not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)

def save(path, data, indent):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=indent)

def get(p, key):
    a, _, b = key.partition(".")
    return (p.get(a) or {}).get(b) if b else p.get(a)

def put(p, key, value):
    a, _, b = key.partition(".")
    if b:
        p[a][b] = value
    else:
        p[a] = value

def flagged(p):
    out = {}
    for key in KEYS:
        v = get(p, key)
        items = v if isinstance(v, list) else [v]
        if any(isinstance(s, str) and SPANISH.search(s) for s in items):
            out[key] = v
    return out

def ask(batch, key, model):
    body = json.dumps({"model": model, "temperature": 0.2, "messages": [
        {"role": "system", "content": PROMPT},
        {"role": "user", "content": json.dumps(batch, ensure_ascii=False)}]}).encode()
    req = urllib.request.Request(URL, body, {
        "Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        reply = json.load(r)
    try:
        text = reply["choices"][0]["message"]["content"].strip()
        text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text)
        return json.loads(text)
    except (KeyError, IndexError, TypeError, AttributeError, ValueError):
        raise BadReply("reply was not valid JSON")

def same_shape(old, new):
    if isinstance(old, str):
        return isinstance(new, str) and bool(new.strip())
    if isinstance(old, list):
        return (isinstance(new, list) and len(new) == len(old)
                and all(o == n or same_shape(o, n) for o, n in zip(old, new)))
    return old == new

def check(batch, out):
    if not isinstance(out, dict) or set(out) != set(batch):
        raise BadReply("wrong file names")
    for name, fields in batch.items():
        got = out[name]
        if not isinstance(got, dict) or set(got) != set(fields):
            raise BadReply(f"{name}: wrong field names")
        for k, old in fields.items():
            if not same_shape(old, got[k]):
                raise BadReply(f"{name}: bad value for {k}")

def main():
    key = os.environ.get("KILOGATE", "").strip()
    if not key:
        sys.exit("The KILOGATE secret is empty or missing.")
    count = os.environ.get("COUNT", "").strip()
    if not count.isdigit() or int(count) < 1:
        sys.exit("Count must be a whole number above 0.")
    model = os.environ["MODEL"].strip()
    wait = float(os.environ.get("RETRY_WAIT", "10"))

    reviewed = set(load(REVIEWED, []))
    cache = load(CACHE, {})
    todo = []
    for path in sorted(glob.glob(f"{PRODUCTS}/*.json")):
        name = os.path.basename(path)
        if name not in reviewed:
            fields = flagged(load(path))
            if fields:
                todo.append((name, fields))
    total, todo = len(todo), todo[:int(count)]
    print(f"{total} products remaining; doing {len(todo)}", flush=True)

    done, failed, fails_in_row, stop = 0, 0, 0, ""
    for i in range(0, len(todo), GROUP):
        batch = dict(todo[i:i + GROUP])
        out = None
        for attempt in range(1, 4):
            try:
                out = ask(batch, key, model)
                check(batch, out)
                break
            except urllib.error.HTTPError as e:
                out, reason = None, f"HTTP {e.code}: {e.read(300).decode(errors='replace')}"
                if e.code in (400, 401, 402, 403, 404):
                    stop = reason  # retrying will not help
                    break
            except (BadReply, OSError, ValueError) as e:
                out, reason = None, str(e)
            print(f"group {i // GROUP + 1}, try {attempt} failed: {reason}", flush=True)
            if attempt < 3:
                time.sleep(wait * attempt)
        if stop:
            break
        if out is None:
            failed += len(batch)
            fails_in_row += 1
            if fails_in_row == 3:
                stop = "3 groups failed in a row"
                break
            continue
        fails_in_row = 0
        for name, fields in batch.items():
            path = f"{PRODUCTS}/{name}"
            p = load(path)
            changed = False
            for k, old in fields.items():
                new = out[name][k]
                if new != old:
                    pairs = zip(old, new) if isinstance(old, list) else [(old, new)]
                    cache.update({o: n for o, n in pairs if o != n})
                    put(p, k, new)
                    changed = True
            if changed:
                save(path, p, 2)
            reviewed.add(name)
            done += 1
        save(CACHE, cache, None)
        save(REVIEWED, sorted(reviewed), 1)
        print(f"saved {done}/{len(todo)}", flush=True)

    summary = f"Translated: {done}. Failed: {failed}. Still remaining: {total - done}."
    if stop:
        summary += f" Stopped early: {stop}"
    print(summary)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(summary + "\n\n")
    if stop or failed:
        sys.exit(1)

if __name__ == "__main__":
    main()

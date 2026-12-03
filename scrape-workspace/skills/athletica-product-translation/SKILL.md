---
name: athletica-product-translation
description: Rewrite Athletica's Spanish product catalogue into simple English in batches of 100, one product at a time, keeping the source structure exactly. Use when the owner asks to translate, rewrite, or continue the product catalogue work, or when a batch of products needs doing.
---

# Athletica product translation

Athletica is a football store. The catalogue comes from Futbolmania in Spanish. Every product must read like a normal shop wrote it, in simple English, with the source structure untouched.

Work in **batches of 100 products**. One product at a time inside the batch. Never generate product text with a script.

## Never type a number

The catalogue size changes. Never write down how many products exist, how many are done, or how many are left. Count them every time:

```bash
# total products
ls scrape-workspace/deliverables/products/*.json | wc -l

# done
wc -l < scrape-workspace/plans/product-rewrite-done.txt

# left = total - done
```

If a document shows a count, treat it as a stale snapshot and recount.

## Files

| What | Path |
|---|---|
| Context | `scrape-workspace/CONTEXT.md` |
| Plan and rules | `scrape-workspace/plans/2026-11-26-product-rewrite-plan.md` |
| Done list (single source of truth) | `scrape-workspace/plans/product-rewrite-done.txt` |
| Queue | `scrape-workspace/plans/boots-queue.txt` |
| Products | `scrape-workspace/deliverables/products/<id>.json` |
| Translation cache | `scrape-workspace/structures/translation-cache.json` |
| Store categories (later pass) | `scrape-workspace/deliverables/classification/categories.json` |
| Model tree (later pass) | `scrape-workspace/deliverables/classification/models.json` |
| Spanish audit | `scrape-workspace/scripts/audit-english.py` |

On GitHub: `https://github.com/REMAREMA6/athletica` (private).

## Before each batch

1. Count done and total. Work out how many are left.
2. Build the queue: products not in the done list. Take the next 100.
   ```bash
   python3 - <<'EOF'
   import glob, json
   done = set(open('scrape-workspace/plans/product-rewrite-done.txt', encoding='utf-8').read().split())
   files = sorted(glob.glob('scrape-workspace/deliverables/products/*.json'))
   queue = [f for f in files if f.split('/')[-1] not in done][:100]
   print('\n'.join(f.split('/')[-1] for f in queue))
   EOF
   ```
3. Write the queue to `scrape-workspace/plans/boots-queue.txt`.

## Each product, one at a time

1. Open the product file.
2. Read the facts from the Futbolmania `source.url` first. If thin, the brand site. If still missing, another retailer. Facts only — never copy another shop's words.
3. Rewrite in place, field by field:
   - `name` — clear and simple.
   - `slug` — English, lowercase, hyphenated, no accents, URL-safe. Add the product ID at the end if two products would collide.
   - `description.subtitle` — one clear line.
   - `description.tagline` — short.
   - `description.intro` — a few short sentences.
   - `description.collection` — keep as the source has it.
   - `description.key_benefits` — same count as the source, each one simplified in place.
4. Leave `category`, `category_slug` and `model` empty. They are a later pass.
5. Leave `price`, `sizes`, `stock` and `asin` empty. Never fill them.
6. Keep `source` exactly as it is — the Spanish original stays.
7. Validate and save:
   ```bash
   python3 -c "import json;p=json.load(open('scrape-workspace/deliverables/products/<id>.json',encoding='utf-8'));print(p['name'],len(p['description']['key_benefits']))"
   ```
8. Append the filename to the done list:
   ```bash
   printf '<id>.json\n' >> scrape-workspace/plans/product-rewrite-done.txt
   ```

## Hard rules

- The agent writes every product itself. No functions, scripts or tools may generate product text. Scripts may read, validate, queue and commit.
- Never merge, split, add or remove fields.
- Never decide the number of key benefits. Copy the source count exactly, including zero.
- No Spanish prose. Proper names are fine.
- No invented facts. If a fact is unknown, leave it out.
- No marketing fluff.
- A product with an empty source description gets a minimal factual subtitle, tagline and intro, and zero benefits.
- Do not touch the existing Sanity image deliverables. No Sanity uploads, no Supabase import.

## End of batch

1. Recount done and total.
2. Commit and push, without being asked.
3. Report: how many done, how many left, and anything that looked wrong.

## Checklist per product

- [ ] No Spanish prose.
- [ ] No machine errors ("Doorman" for goalkeeper, "price" for pride).
- [ ] Slug English, lowercase, hyphenated, unique.
- [ ] Subtitle, tagline, intro separate and simple.
- [ ] Same number of key benefits as the source.
- [ ] Category, category_slug and model empty.
- [ ] Price, sizes, stock, ASIN empty.
- [ ] `source` untouched.
- [ ] File saved and marked done.
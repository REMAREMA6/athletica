import os
os.chdir('frontend')

def sub(p, a, b):
    s = open(p).read()
    assert a in s, (p, a)
    open(p, 'w').write(s.replace(a, b, 1))

p = 'src/lib/data.ts'
s = open(p).read()
a = s.index('export function applyOffice(')
b = s.index('  const by = new Map((changes')
s = s[:a] + r'''/** Product fields the office can change. Only the changed ones are saved. */
export type Details = Partial<{ n: string; b: string; c: string; cl: string; g: string; a: "a" | "k"; st: string; in: string; tg: string; gal: string[] }>;
export type Saving = { slug: string; price: number | null; hidden: boolean; deleted: boolean; is_new: boolean; details: Details | null };

const colourKey = (cl: string) => cl.toLowerCase().split(/[^a-z]+/).filter(Boolean)[0] ?? "";

function changed(c: Card, o: Saving): Card {
  const d = o.details ?? {};
  const next = { ...c };
  for (const k of ["n", "b", "c", "cl", "g", "a", "st"] as const) if (d[k] !== undefined) (next as Record<string, unknown>)[k] = d[k];
  if (d.cl !== undefined) next.k = colourKey(d.cl);
  if (d.gal?.[0]) next.m = d.gal[0];
  if (o.price) next.pr = o.price;
  return next;
}

const blankCard = (s: string): Card => ({ i: "", s, n: "", b: "", c: "accessories", a: "a", g: "Unisex", k: "", cl: "", m: "", t: "", st: "", pm: "", r: "", sm: "" });

/** Every product that is not deleted, hidden ones included. New products come first. */
export function allCards(products: Saving[]): Card[] {
  const saved = new Map(products.map((p) => [p.slug, p]));
  if (!saved.size) return catalog;
  const added = products.filter((p) => p.is_new && !p.deleted).map((p) => changed(blankCard(p.slug), p)).reverse();
  return [...added, ...catalog.flatMap((c) => {
    const o = saved.get(c.s);
    return !o ? [c] : o.deleted ? [] : [changed(c, o)];
  })];
}

/** One product's full page data with the office changes. Null when there is no such product or it is deleted. */
export function productFor(slug: string, o?: Saving): Product | null {
  if (o?.deleted) return null;
  const base: Product | null = getProduct(slug) ?? (o?.is_new
    ? { i: "", s: slug, n: "", b: "", c: "accessories", a: "a", g: "Unisex", cl: "", m: "", gal: [], tr: "", st: "", tg: "", in: "", co: "", kb: [], td: {}, pm: "", pr: 0, sz: [] }
    : null);
  if (!base) return null;
  const p = { ...base, ...o?.details };
  return { ...p, m: p.gal[0] ?? p.m };
}

export function applyOffice(products: Saving[], changes?: CategoryChange[]) {
  const hidden = new Set(products.filter((p) => p.hidden).map((p) => p.slug));
  const all = allCards(products);
  live = hidden.size ? all.filter((c) => !hidden.has(c.s)) : all;
''' + s[b:]
s = s.replace('export function query(f: Filters, from: Card[] = live) {', 'export function query(f: Filters, from: Card[] = live, size = PAGE_SIZE) {')
s = s.replace('pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),', 'pages: Math.max(1, Math.ceil(total / size)),')
s = s.replace('items: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),', 'items: list.slice((page - 1) * size, page * size),')
open(p, 'w').write(s)

p = 'src/lib/office.ts'
sub(p, 'import postgres from "postgres";', 'import { gzipSync, gunzipSync } from "node:zlib";\nimport postgres from "postgres";\nimport type { Details, Saving } from "./data";')
sub(p, 'export type Override = { slug: string; price: number | null; sizes: string[] | null; in_stock: boolean; hidden: boolean; affiliate_url: string | null };', 'export type Override = Saving & { sizes: string[] | null; in_stock: boolean; affiliate_url: string | null };')
sub(p, '''    select slug, price::float8 as price, sizes, in_stock, hidden, affiliate_url from office_products`;''', '''    select slug, price::float8 as price, sizes, in_stock, hidden, affiliate_url, details, is_new, deleted\n    from office_products order by updated_at`;''')
sub(p, '''      return await (fresh ? read() : unstable_cache(read, ["office"], { revalidate: 60, tags: ["office"] })());''', '''      return fresh ? await read() : JSON.parse(gunzipSync(Buffer.from(await cached(), "base64")).toString());''')
sub(p, '/** Empty when there is no database', '''// Kept compressed: Next does not cache more than 2MB, and bulk changes can cover thousands of products.\nconst cached = unstable_cache(async () => gzipSync(JSON.stringify(await read())).toString("base64"), ["office-v2"], { revalidate: 60, tags: ["office"] });\n\n/** Empty when there is no database''')
s = open(p).read()
a = s.index('export const saveOverride'); b = s.index('/** null puts the original back. */')
s = s[:a] + r'''export const saveOverride = (o: Override) =>
  write(o.slug, () => sql!`
    insert into office_products (slug, price, sizes, in_stock, hidden, affiliate_url, details, is_new, deleted)
    values (${o.slug}, ${o.price}, ${o.sizes}, ${o.in_stock}, ${o.hidden}, ${o.affiliate_url},
            ${o.details ? sql!.json(o.details) : null}, ${o.is_new}, ${o.deleted})
    on conflict (slug) do update set
      price = excluded.price, sizes = excluded.sizes, in_stock = excluded.in_stock, hidden = excluded.hidden,
      affiliate_url = excluded.affiliate_url, details = excluded.details, deleted = excluded.deleted, updated_at = now()`);

export type Bulk = { price: number | null } | { hidden: boolean } | { in_stock: boolean } | { deleted: boolean } | { details: Details };

/** The same change to many products. Everything else about them stays as it is. */
export function saveMany(slugs: string[], change: Bulk) {
  return write(`${slugs.length} products`, () => {
    if ("details" in change)
      return sql!`
        insert into office_products (slug, details) select s, ${sql!.json(change.details)} from unnest(${slugs}::text[]) as s
        on conflict (slug) do update set details = coalesce(office_products.details, '{}'::jsonb) || excluded.details, updated_at = now()`;
    const [column, value] = Object.entries(change)[0];
    return sql!`
      insert into office_products (slug, ${sql!(column)}) select s, ${value} from unnest(${slugs}::text[]) as s
      on conflict (slug) do update set ${sql!(column)} = excluded.${sql!(column)}, updated_at = now()`;
  });
}

export async function saveImage(type: string, bytes: Buffer): Promise<string | null> {
  if (!sql) return null;
  try {
    const [row] = await sql<{ id: string }[]>`insert into office_images (type, bytes) values (${type}, ${bytes}) returning id`;
    return `/img/${row.id}`;
  } catch (e) {
    console.error("office: could not save picture", e);
    return null;
  }
}

export async function getImage(id: string): Promise<{ type: string; bytes: Buffer } | null> {
  if (!sql || !/^[0-9a-f-]{36}$/.test(id)) return null;
  try {
    const [row] = await sql<{ type: string; bytes: Buffer }[]>`select type, bytes from office_images where id = ${id}`;
    return row ?? null;
  } catch (e) {
    console.error("office: could not read picture", e);
    return null;
  }
}

''' + s[b:]
open(p, 'w').write(s)

p = 'src/app/p/[slug]/page.tsx'
sub(p, 'catLabel, getProduct, img, options, pick, pickRe, type Card', 'catLabel, img, options, pick, pickRe, productFor, type Card')
sub(p, '''  const p = getProduct((await params).slug);\n  return''', '''  const { slug } = await params;\n  const p = productFor(slug, (await loadStore()).products.find((x) => x.slug === slug));\n  return''')
s = open(p).read()
a = s.index('  const base = getProduct(slug);'); b = s.index('  const inStock = o?.in_stock')
s = s[:a] + '''  // Changes made in the office sit on top of the product file. New products exist only there.\n  const o = (await loadStore()).products.find((x) => x.slug === slug);\n  const base = productFor(slug, o);\n  if (!base || o?.hidden) notFound();\n  const p = { ...base, pr: o?.price ?? base.pr, sz: o?.sizes ?? base.sz };\n''' + s[b:]
s = s.replace('<p className="mt-2 text-xs text-neutral-500">Ref: {p.i}</p>', '{p.i && <p className="mt-2 text-xs text-neutral-500">Ref: {p.i}</p>}')
open(p, 'w').write(s)

p = 'tests/office_test.py'
s = open(p).read()
s = s.replace('delete from office_clicks")', 'delete from office_clicks; delete from office_images")')
block = r'''    # --- add a product
    def db(q):
        return sql(q)

    def visit(path):
        response = page.goto(f"{BASE}{path}")
        return response.status, page.locator("main").inner_text()

    def found(term, s):
        page.goto(f"{BASE}/search?q={quote(term)}")
        page.locator("main [data-count]").wait_for()
        return page.locator(f'main a[href="/p/{s}"]').count() > 0

    page.goto(f"{BASE}/office")
    page.get_by_role("link", name="Add product").click()
    page.fill("main input[name=name]", "Zed Test Boot")
    page.fill("main input[name=brand]", "Zedbrand")
    page.select_option("main select[name=category]", "boots")
    page.fill("main input[name=colour]", "Red")
    page.fill("main textarea[name=description]", "First line.\nSecond line.")
    page.set_input_files("main input[name=files]", str(shots / "01-product-before.png"))
    page.wait_for_function("!document.querySelector('main button').disabled")
    page.fill("main input[name=price]", "55")
    page.fill("main input[name=sizes]", "40, 41")
    save()
    new = "zed-test-boot-red"
    check("New product is in the database", db(f"select is_new, price, details->>'n' from office_products where slug='{new}'") == "t|55.00|Zed Test Boot")
    shot("14-new-product-form")
    picture = db(f"select details->'gal'->>0 from office_products where slug='{new}'")
    loaded = page.request.get(f"{BASE}{picture}")
    check("Uploaded picture is served", loaded.status == 200 and loaded.headers["content-type"] == "image/jpeg", picture)
    status, text = visit(f"/p/{new}")
    check("New product has its own store page", status == 200 and "55.00" in text and "41" in text and "Second line." in text, f"status {status}")
    shot("15-new-product-page")
    check("New product is in search", found("Zed Test", new))
    status, text = visit("/brand/zedbrand")
    check("New brand has its own page", status == 200 and "Zed Test Boot" in text, f"status {status}")

    # --- change name, brand, category, description and pictures of an existing product
    def fields():
        return {k: page.locator(f"main [name={k}]").input_value() for k in ["name", "brand", "category", "description"]}

    edit()
    before = fields()
    pictures = page.locator("main input[name=gal]").count()
    page.fill("main input[name=name]", "Renamed Test Studs")
    page.fill("main input[name=brand]", "Zedbrand")
    page.select_option("main select[name=category]", "socks")
    page.fill("main textarea[name=description]", "A new description.")
    address = "https://example.com/new-picture.jpg"
    page.fill("main textarea[name=addresses]", address)
    save()
    status, text = visit(f"/p/{slug}")
    check("Store page shows the new name and description", "renamed test studs" in text.lower() and "A new description." in text)
    check("Picture was added", page.locator(f'main img[src="{address}"]').count() > 0)
    status, text = visit("/c/socks/zedbrand")
    check("Product moved to the new category and brand", status == 200 and "Renamed Test Studs" in text)
    shot("16-moved-product")
    edit()
    page.fill("main input[name=name]", before["name"])
    page.fill("main input[name=brand]", before["brand"])
    page.select_option("main select[name=category]", before["category"])
    page.fill("main textarea[name=description]", before["description"])
    page.locator("main input[name=remove]").nth(pictures).check()
    save()
    left = db(f"select coalesce(details::text,'') from office_products where slug='{slug}'")
    check("Putting everything back leaves no changes saved", left == "", left)

    # --- delete one product and bring it back
    def delete(sure):
        page.goto(f"{BASE}/office?p={new}")
        if sure:
            page.check("main input[name=sure]")
        page.get_by_role("button", name="Delete product").click()

    delete(False)
    page.wait_for_url("**error=sure")
    check("Delete without confirming does nothing", db(f"select deleted from office_products where slug='{new}'") == "f")
    delete(True)
    page.wait_for_url("**view=deleted*")
    shot("17-deleted-list")
    status, _ = visit(f"/p/{new}")
    check("Deleted product page is gone", status == 404, f"status {status}")
    check("Deleted product is gone from search", not found("Zed Test", new))
    page.goto(f"{BASE}/office?view=deleted")
    page.get_by_role("button", name="Bring back").click()
    page.get_by_role("status").filter(has_text="Saved").wait_for()
    status, _ = visit(f"/p/{new}")
    check("Deleted product can be brought back", status == 200, f"status {status}")

    # --- many products at once
    def apply(action, everything=False, value="", category=""):
        if everything:
            page.check("main input[name=all]")
        page.select_option("main select[name=action]", action)
        page.fill("main input[name=value]", value)
        page.select_option("main select[name=to_category]", category)
        page.get_by_role("button", name="Apply").click()

    def saved():
        page.get_by_role("status").filter(has_text="Saved").wait_for()

    page.goto(f"{BASE}/office?q=studiamonds")
    ticks = page.locator("main input[name=slug]")
    chosen = [ticks.nth(0).get_attribute("value"), ticks.nth(1).get_attribute("value")]
    ticks.nth(0).check()
    ticks.nth(1).check()
    apply("price", value="12.50")
    saved()
    inlist = ",".join(f"'{c}'" for c in chosen)
    check("Price set on the two ticked products only", db(f"select count(*) from office_products where price=12.50") == "2" and db(f"select count(*) from office_products where price=12.50 and slug in ({inlist})") == "2")
    status, text = visit(f"/p/{chosen[1]}")
    check("Store shows the bulk price", "12.50" in text)

    page.goto(f"{BASE}/office?cat=accessories")
    apply("out", everything=True)
    saved()
    count = int(db("select count(*) from office_products where not in_stock"))
    shot("18-bulk")
    check("Every product in a category changed in one go", count > 500, f"{count} products")
    status, text = visit(f"/p/{chosen[0]}")
    check("Store still shows changes after a very large one", "out of stock" in text.lower() and "12.50" in text)
    page.goto(f"{BASE}/office?cat=accessories")
    apply("in", everything=True)
    saved()
    check("And changed back", db("select count(*) from office_products where not in_stock") == "0")

    page.goto(f"{BASE}/office?brand=Zedbrand")
    apply("category", everything=True, category="balls")
    saved()
    status, text = visit("/c/balls/zedbrand")
    check("Many products can move category", status == 200 and "Zed Test Boot" in text)
    page.goto(f"{BASE}/office?brand=Zedbrand")
    apply("delete", everything=True)
    page.wait_for_url("**error=sure")
    check("Bulk delete needs confirming", db(f"select deleted from office_products where slug='{new}'") == "f")
    page.goto(f"{BASE}/office")
    check("Changing all results needs a search first", page.locator("main input[name=all]").count() == 0)
'''
a = s.index('    page.goto(f"{BASE}/office")\n    page.click("text=Sign out")')
s = s[:a] + block + '\n    page.goto(f"{BASE}/office")\n' + s[a:]
open(p, 'w').write(s)

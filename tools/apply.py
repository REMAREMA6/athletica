import os
os.chdir('frontend')

def sub(p, a, b):
    s = open(p).read()
    assert a in s, (p, a)
    open(p, 'w').write(s.replace(a, b, 1))

p='src/lib/data.ts'
sub(p,'k: string; cl: string; m: string; t: string; st: string; pm: string; r: string; sm: string;\n};','k: string; cl: string; m: string; t: string; st: string; pm: string; r: string; sm: string;\n  /** Price set in the office. */\n  pr?: number;\n};')
sub(p,'export const CATEGORIES = [','const ORIGINAL_CATEGORIES = [')
sub(p,'] as const;\n\nexport const catLabel = (slug: string) => CATEGORIES.find((c) => c.slug === slug)?.label ?? "Shop";','''] as const;

export type Category = { slug: string; label: string; intro: string };
export type CategoryChange = { slug: string; label: string; order: number };
export const CATEGORIES: readonly Category[] = ORIGINAL_CATEGORIES;

// What the store shows: the files plus what the office saved (see store.ts).
let live: Card[] = [];
let liveCategories: readonly Category[] = CATEGORIES;

export function applyOffice(products: { slug: string; price: number | null; hidden: boolean }[], changes?: CategoryChange[]) {
  const saved = new Map(products.map((p) => [p.slug, p]));
  live = saved.size
    ? catalog.filter((c) => !saved.get(c.s)?.hidden).map((c) => {
        const price = saved.get(c.s)?.price;
        return price ? { ...c, pr: price } : c;
      })
    : catalog;
  const by = new Map((changes ?? []).map((c) => [c.slug, c]));
  liveCategories = CATEGORIES.map((c, i) => ({ ...c, label: by.get(c.slug)?.label || c.label, order: by.get(c.slug)?.order ?? i + 1 }))
    .sort((a, b) => a.order - b.order);
}

export const categories = () => liveCategories;
export const liveCards = () => live;
export const catLabel = (slug: string) => liveCategories.find((c) => c.slug === slug)?.label ?? "Shop";''')
s=open(p).read()
a=s.index('const byBrandCount'); b=s.index('export const brandSlug')
s=s[:a]+s[b:]
s=s.replace('export const brandFromSlug = (s: string) => brands.find(([b]) => brandSlug(b) === s)?.[0];','''export function brands(): [string, number][] {
  const m = new Map<string, number>();
  for (const c of live) m.set(c.b, (m.get(c.b) ?? 0) + 1);
  return [...m.entries()].filter(([b]) => b).sort((a, b) => b[1] - a[1]);
}
export const brandFromSlug = (s: string) => brands().find(([b]) => brandSlug(b) === s)?.[0];''')
s=s.replace('function facet(f: Filters, key: keyof Filters, pick: (c: Card) => string) {','function facet(from: Card[], f: Filters, key: keyof Filters, pick: (c: Card) => string) {')
s=s.replace('for (const c of catalog) if (matches(c, f, key))','for (const c of from) if (matches(c, f, key))')
s=s.replace('''export function query(f: Filters) {
  let list = catalog.filter''','''/** from: the office searches the whole catalog, hidden products included. */
export function query(f: Filters, from: Card[] = live) {
  let list = from.filter''')
s=s.replace('facet(f, ','facet(from, f, ')
s=s.replace('for (const c of catalog) if (c.c === cat && c.b)','for (const c of live) if (c.c === cat && c.b)')
a=s.index('export function pick(f')
open(p,'w').write(s[:a]+s[a:].replace('catalog.','live.'))

p='src/lib/banners.ts'
sub(p,'export type Tile = { title: string; href: string; photo: string };','''export type Tile = { title: string; href: string; photo: string };
export type Slide = { title: string; text: string; cta: string; href: string; photo: string };
export type Announcement = { text: string; button: string; href: string };
export const ANNOUNCEMENT: Announcement = { text: "Thousands of football products", button: "Shop by brand", href: "/brands" };''')
s=open(p).read()
s+='''
export type BannerKey = keyof typeof BANNERS;

const big = (p: string) => p.replace("w=900", "w=1800");
export const HERO: Slide[] = [
  { title: "Born to fly", text: "Boots built for speed from Nike, adidas, Puma and more.", cta: "Shop boots", href: "/c/boots", photo: big(PHOTO.whiteBoots) },
  { title: "Own the pitch", text: "The new season’s boots, ready for every surface.", cta: "Shop Nike", href: "/brand/nike", photo: big(PHOTO.cleatsNight) },
  { title: "Match day ready", text: "Club and national team jerseys, home, away and retro.", cta: "Shop jerseys", href: "/c/jerseys", photo: big(PHOTO.stadium) },
  { title: "Safe hands", text: "Goalkeeper gloves with the grip to hold on to everything.", cta: "Shop gloves", href: "/c/goalkeeper-gloves", photo: big(PHOTO.keeper) },
  { title: "Play for the crowd", text: "Balls, kits and gear for the biggest nights.", cta: "Shop balls", href: "/c/balls", photo: big(PHOTO.crowd) },
];
'''
open(p,'w').write(s)

sub('src/components/Hero.tsx','export type Slide = { title: string; text: string; cta: string; href: string; photo: string };','import type { Slide } from "@/lib/banners";')

p='src/components/Home.tsx'
s=open(p).read()
s=s.replace('import { BANNERS, PHOTO } from "@/lib/banners";\nimport { Hero, type Slide } from "./Hero";','import { loadStore } from "@/lib/store";\nimport { Hero } from "./Hero";')
a=s.index('export function Home() {'); b=s.index('  const nat = ')
s=s[:a]+'''export async function Home() {
  const { hero, banners: BANNERS } = await loadStore();
'''+s[b:]
s=s.replace('<Hero slides={slides} />','<Hero slides={hero} />')
open(p,'w').write(s)

p='src/components/BannerRow.tsx'
sub(p,'{tiles.map((t) => <Cell key={t.title} t={t} shape={shape} />)}','{tiles.map((t, i) => <Cell key={i} t={t} shape={shape} />)}')
sub(p,'''          {tiles.map((t) => (\n            <div key={t.title}''','''          {tiles.map((t, i) => (\n            <div key={i}''')

p='src/components/Nav.tsx'
s=open(p).read()
a=s.index('const ITEMS'); b=s.index('export function Nav()')
s=s[:a]+s[b:]
s=s.replace('export function Nav() {\n  const path = usePathname();','''export function Nav({ categories }: { categories: { slug: string; label: string }[] }) {\n  const path = usePathname();\n  const items = [...categories.map((c) => [c.label, `/c/${c.slug}`]), ["Brands", "/brands"]];''')
s=s.replace('{ITEMS.map(','{items.map(')
open(p,'w').write(s)

p='src/components/Header.tsx'
sub(p,'export function Header() {','export function Header({ categories }: { categories: { slug: string; label: string }[] }) {')
sub(p,'<Nav />','<Nav categories={categories} />')
s=open(p).read(); a=s.index('export function PromoStrip')
open(p,'w').write(s[:a]+'''export function PromoStrip({ text, button, href }: { text: string; button: string; href: string }) {
  if (!text) return null;
  return (
    <div className="bg-lime text-black">
      <div className="container-x flex flex-wrap items-center justify-center gap-x-4 gap-y-1 py-2 text-center md:h-10 md:py-0 text-[13px] font-bold uppercase tracking-wide">
        <span>{text}</span>
        {button && href && <Link href={href} className="focus-ring rounded-full bg-black px-3 py-1 text-[11px] text-lime transition hover:bg-neutral-800">{button}</Link>}
      </div>
    </div>
  );
}
''')

p='src/components/Footer.tsx'
sub(p,'import { CATEGORIES } from "@/lib/data";','import type { Category } from "@/lib/data";')
sub(p,'export function Footer() {','export function Footer({ categories }: { categories: readonly Category[] }) {')
sub(p,'CATEGORIES.slice(0, 6)','categories.slice(0, 6)'); sub(p,'CATEGORIES.slice(6)','categories.slice(6)')

p='src/app/layout.tsx'
sub(p,'import { Footer } from "@/components/Footer";','import { Footer } from "@/components/Footer";\nimport { loadStore } from "@/lib/store";\nimport { categories } from "@/lib/data";')
sub(p,'export default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (','export default async function RootLayout({ children }: { children: React.ReactNode }) {\n  const { announcement } = await loadStore();\n  return (')
sub(p,'<Header />\n        <PromoStrip />','<Header categories={categories().map(({ slug, label }) => ({ slug, label }))} />\n        <PromoStrip {...announcement} />')
sub(p,'<Footer />','<Footer categories={categories()} />')

p='src/components/Listing.tsx'
sub(p,'import { query, PAGE_SIZE, type Filters } from "@/lib/data";','import { query, PAGE_SIZE, type Filters } from "@/lib/data";\nimport { loadStore } from "@/lib/store";')
sub(p,'export function Listing(','export async function Listing(')
sub(p,'  const r = query(filters);','  await loadStore();\n  const r = query(filters);')

for p in ['src/app/c/[cat]/page.tsx','src/app/c/[cat]/[brand]/page.tsx']:
    s=open(p).read()
    s=s.replace('CATEGORIES, ','categories, ').replace('CATEGORIES.find','categories().find')
    s='import { loadStore } from "@/lib/store";\n'+s
    s=s.replace('  const { cat','  await loadStore();\n  const { cat')
    open(p,'w').write(s)
p='src/app/brand/[brand]/page.tsx'
sub(p,'  const { brand: slug } = await params;','  await loadStore();\n  const { brand: slug } = await params;')
sub(p,'import { Listing }','import { loadStore } from "@/lib/store";\nimport { Listing }')
p='src/app/brands/page.tsx'
sub(p,'import { brands, brandSlug, catalog, img } from "@/lib/data";','import { brands, brandSlug, img, liveCards } from "@/lib/data";\nimport { loadStore } from "@/lib/store";')
sub(p,'export default function Page() {\n  const top = brands.slice(0, 60);','export default async function Page() {\n  await loadStore();\n  const top = brands().slice(0, 60);')
sub(p,'catalog.find','liveCards().find')
p='src/app/api/cards/route.ts'
sub(p,'import { catalog } from "@/lib/data";','import { liveCards } from "@/lib/data";\nimport { loadStore } from "@/lib/store";')
sub(p,'export function GET(req: Request) {','export async function GET(req: Request) {\n  await loadStore();')
sub(p,'catalog.map','liveCards().map')

sub('src/components/ProductCard.tsx','        {p.cl && <p','        {p.pr ? <p className="mt-1 text-[15px] font-extrabold text-white">€{p.pr.toFixed(2)}</p> : null}\n        {p.cl && <p')
p='src/components/FavList.tsx'
sub(p,'type C = { s: string; n: string; b: string; m: string; st: string };','type C = { s: string; n: string; b: string; m: string; st: string; pr?: number };')
sub(p,'{p.n}</h3></Link>','{p.n}</h3>{p.pr ? <p className="mt-1 text-sm font-extrabold">€{p.pr.toFixed(2)}</p> : null}</Link>')

p='src/app/p/[slug]/page.tsx'
sub(p,'import { getOverride } from "@/lib/office";','import { loadStore } from "@/lib/store";')
sub(p,'  const o = await getOverride(slug);','  const o = (await loadStore()).products.find((x) => x.slug === slug);')
sub(p,'            <button disabled className="mt-3 w-full cursor-not-allowed rounded-full bg-lime/30 py-3.5 text-sm font-extrabold uppercase tracking-wide text-lime/70">Add to bag</button>','''            {o?.affiliate_url && inStock\n              ? <a href={`/go/${p.s}`} target="_blank" rel="sponsored nofollow noopener" className="mt-3 block w-full rounded-full bg-lime py-3.5 text-center text-sm font-extrabold uppercase tracking-wide text-black transition hover:bg-white">Buy now</a>\n              : <button disabled className="mt-3 w-full cursor-not-allowed rounded-full bg-lime/30 py-3.5 text-sm font-extrabold uppercase tracking-wide text-lime/70">Add to bag</button>}''')

p='tests/office_test.py'
s=open(p).read()
s=s.replace('empties office_products','empties the office tables')
s=s.replace('sql("delete from office_products")\nwith','sql("delete from office_products; delete from office_settings; delete from office_clicks")\nwith')
s=s.replace('''        page.get_by_role("button", name="Save").click()''','''        page.get_by_role("button", name="Save", exact=True).click()''')
s=s.replace('''    shot("05-product-new-price")\n''','''    shot("05-product-new-price")

    def in_search():
        page.goto(f"{BASE}/search?q={quote(name)}")
        page.locator("main [data-count]").wait_for()
        link = page.locator(f'main article:has(a[href="/p/{slug}"])')
        return link.first.text_content() if link.count() else None

    listed = in_search()
    check("Search results show the new price", listed and "79.99" in listed)
''')
s=s.replace('''    shot("07-product-hidden")\n''','''    shot("07-product-hidden")
    check("Hidden product is gone from search", in_search() is None)

    edit()
    check("Office can still open a hidden product", page.locator("main input[name=hidden]").is_checked())
''')
s=s.replace('''    shot("08-product-restored")\n''','''    shot("08-product-restored")

    # --- affiliate link and clicks
    link = "https://example.com/shop?item=1"
    edit()
    page.fill("main input[name=affiliate_url]", "javascript:alert(1)")
    page.get_by_role("button", name="Save", exact=True).click()
    page.wait_for_url("**error=link")
    check("An unsafe affiliate link is refused", sql(f"select coalesce(affiliate_url,'') from office_products where slug='{slug}'") == "")
    edit()
    page.fill("main input[name=affiliate_url]", link)
    save()
    product()
    check("Store page shows Buy now", page.locator(f'main a[href="/go/{slug}"]').count() == 1)
    shot("09-buy-now")
    for _ in range(2):
        hop = page.request.get(f"{BASE}/go/{slug}", max_redirects=0)
    check("Buy now sends the shopper to the link", hop.status == 302 and hop.headers["location"] == link, hop.headers.get("location", ""))
    clicks = sql(f"select sum(clicks) from office_clicks where slug='{slug}'")
    check("Clicks are counted in the database", clicks == "2", clicks)
    page.goto(f"{BASE}/office?tab=clicks")
    cells = page.locator("main tbody tr td")
    cells.first.wait_for()
    check("Office shows the click count", cells.nth(1).text_content() == "2" and cells.nth(2).text_content() == "2")
    shot("10-clicks")

    def setting(key):
        return sql(f"select value::text from office_settings where key='{key}'")

    def original(path):
        page.goto(f"{BASE}{path}")
        page.get_by_role("button", name="Put the original back").click()
        page.get_by_role("status").filter(has_text="Saved").wait_for()

    def home():
        page.goto(f"{BASE}/")
        return page.locator("body").text_content()

    # --- announcement
    page.goto(f"{BASE}/office?tab=home&part=announcement")
    page.fill("main input[name=text]", "Test sale this week")
    save()
    check("Announcement is in the database", "Test sale this week" in setting("announcement"))
    check("Home page shows the new announcement", "Test sale this week" in home())
    shot("11-announcement")
    original("/office?tab=home&part=announcement")
    check("Original announcement comes back", "Thousands of football products" in home() and setting("announcement") == "")

    # --- top slides and a banner row
    for part, label in [("hero", "Test top slide"), ("clubs", "Test club banner")]:
        page.goto(f"{BASE}/office?tab=home&part={part}")
        page.fill("main input[name=title_0]", label)
        save()
        key = "hero" if part == "hero" else f"banners:{part}"
        check(f"{label} is in the database", label in setting(key))
        check(f"Home page shows the {label.lower()}", label in home())
        shot(f"12-{part}")
        original(f"/office?tab=home&part={part}")
        check(f"Original {part} comes back", label not in home())
    page.goto(f"{BASE}/office?tab=home&part=clubs")
    page.fill("main input[name=href_0]", "javascript:alert(1)")
    page.get_by_role("button", name="Save", exact=True).click()
    page.wait_for_url("**error=link")
    check("An unsafe banner link is refused", setting("banners:clubs") == "")

    # --- categories
    def menu():
        page.goto(f"{BASE}/c/balls")
        return page.locator('nav[aria-label="Categories"] a').all_text_contents()

    page.goto(f"{BASE}/office?tab=categories")
    page.fill("main input[name=label_boots]", "Test boots")
    page.fill("main input[name=order_boots]", "99")
    save()
    items = menu()
    check("Menu shows the new category name and order", items[-2:] == ["Test boots", "Brands"], ", ".join(items[-3:]))
    shot("13-categories")
    original("/office?tab=categories")
    check("Original categories come back", menu()[0] == "Boots")
''')
s=s.replace('import os, pathlib, subprocess\n','import os, pathlib, subprocess\nfrom urllib.parse import quote\n')
open(p,'w').write(s)

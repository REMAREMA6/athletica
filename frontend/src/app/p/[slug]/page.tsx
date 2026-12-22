import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { brandSlug, catLabel, img, options, pick, pickRe, productFor, type Card } from "@/lib/data";
import { loadStore } from "@/lib/store";
import { Gallery } from "@/components/Gallery";
import { FavButton } from "@/components/Fav";
import { ProductCard } from "@/components/ProductCard";
import { Row } from "@/components/Row";
import { CheckIcon, ReturnIcon, ShieldIcon, TruckIcon } from "@/components/Icons";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const p = productFor(slug, (await loadStore()).products.find((x) => x.slug === slug));
  return { title: p?.n ?? "Product", description: p?.st };
}

type RowDef = [string, string, Card[]];

function Rows({ rows }: { rows: RowDef[] }) {
  return (
    <div className="-mx-[clamp(14px,3vw,32px)]">
      {rows.map(([t, more, items]) => (
        <Row key={t} title={t} more={more}>
          {items.map((it) => <div key={it.s} className="w-[44vw] shrink-0 snap-start sm:w-[230px]"><ProductCard p={it} /></div>)}
        </Row>
      ))}
    </div>
  );
}

export default async function Page({ params }: P) {
  const { slug } = await params;
  // Changes made in the office sit on top of the product file. New products exist only there.
  const o = (await loadStore()).products.find((x) => x.slug === slug);
  const base = productFor(slug, o);
  if (!base || o?.hidden) notFound();
  const p = { ...base, pr: o?.price ?? base.pr, sz: o?.sizes ?? base.sz };
  const inStock = o?.in_stock ?? true;
  const opts = options(p.pm, p.s);
  const aud = { aud: p.a };
  const cat = catLabel(p.c).toLowerCase();
  const isBoot = p.c === "boots";
  const not = (list: Card[]) => list.filter((c) => c.s !== p.s).slice(0, 12);
  const rivals = not(pick({ ...aud, cat: p.c }, 400).filter((c) => c.b !== p.b));

  // Product rows: straight after the top block.
  const rows: RowDef[] = isBoot
    ? [
        ["Lower-range boots", `/brand/${brandSlug(p.b)}`, not(pickRe({ ...aud, cat: p.c, brand: p.b }, /\b(Pro|Academy|League|Club)\b/i, 13))],
        [`Other top ${p.b} models`, `/brand/${brandSlug(p.b)}`, not(pickRe({ ...aud, cat: p.c, brand: p.b }, /\b(Elite|Ultimate)\b/i, 13))],
        ["Rivals from other brands", `/c/${p.c}`, rivals],
        [`More ${p.cl.toLowerCase()} boots`, `/c/${p.c}`, not(pick({ ...aud, cat: p.c }, 400).filter((c) => c.cl === p.cl && c.b !== p.b))],
        ["Soft-ground boots", `/c/${p.c}`, not(pickRe({ ...aud, cat: p.c }, /\bSG\b/i, 13))],
      ]
    : [
        [`More ${p.b} ${cat}`, `/brand/${brandSlug(p.b)}`, not(pick({ ...aud, cat: p.c, brand: p.b }, 13))],
        [`Other brands’ ${cat}`, `/c/${p.c}`, rivals],
      ];

  // Accessory rows: close the page on boots.
  const acc = (re: RegExp) => not(pickRe({ ...aud, cat: "accessories" }, re, 12));
  const extras: RowDef[] = isBoot
    ? [
        ["Grip socks and socks", "/c/socks", not(pick({ ...aud, cat: "socks" }, 12))],
        ["Shin guards", "/c/shin-guards", not(pick({ ...aud, cat: "shin-guards" }, 12))],
        ["Goalkeeper gloves", "/c/goalkeeper-gloves", not(pick({ ...aud, cat: "goalkeeper-gloves" }, 12))],
        ["Supports and tape", "/c/accessories", acc(/\btape\b|\bsupport\b|\bankle\b|\bknee\b|wristband/i)],
        ["Boot accessories", "/c/accessories", acc(/\blaces?\b|\bstuds?\b|\binsoles?\b|boot bag/i)],
        ["Bags and bottles", "/c/accessories", acc(/\bbag\b|backpack|bottle/i)],
        ["Balls", "/c/balls", not(pick({ ...aud, cat: "balls" }, 12))],
      ]
    : [];

  const specs = Object.entries(p.td ?? {}).filter(([, v]) => v);
  const table = [["Brand", p.b], ["Category", catLabel(p.c)], ["Colour", p.cl], ["Gender", p.g], ["Traction", p.tr], ...specs.map(([k, v]) => [k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), v] as [string, string])].filter(([, v]) => v);

  return (
    <div className="container-x pt-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <Link href="/" className="hover:text-lime">Home</Link> / <Link href={`/c/${p.c}`} className="hover:text-lime">{catLabel(p.c)}</Link> / <Link href={`/brand/${brandSlug(p.b)}`} className="hover:text-lime">{p.b}</Link>
      </nav>

      {/* Phone: name, photos, options + intro, buy box, rows.
          Desktop: photos | name + options + intro | buy box, then full-width rows. */}
      <div className="mt-6 grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid min-w-0 content-start gap-x-8 gap-y-5 lg:col-start-1 lg:row-start-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <header className="min-w-0 lg:col-start-2 lg:row-start-1">
          <Link href={`/brand/${brandSlug(p.b)}`} className="text-xs font-bold uppercase tracking-[0.2em] text-lime">{p.b}</Link>
          <h1 className="font-display mt-2 text-4xl font-extrabold uppercase leading-[0.98] lg:text-3xl">{p.n}</h1>
          {p.i && <p className="mt-2 text-xs text-neutral-500">Ref: {p.i}</p>}
          {p.st && <p className="mt-3 text-sm text-neutral-300">{p.st}</p>}
        </header>

        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Gallery images={p.gal} alt={p.n} />
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-start-2">
          {opts.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Other options</h2>
              <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1">
                <span className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white ring-2 ring-lime">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(p.m, 140)} alt={p.cl} className="h-full w-full object-contain p-1" />
                </span>
                {opts.map((o) => (
                  <Link key={o.s} href={`/p/${o.s}`} title={o.cl || o.n} className="focus-ring h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white opacity-80 transition hover:opacity-100 hover:ring-2 hover:ring-lime">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img(o.m, 140)} alt={o.cl || o.n} loading="lazy" className="h-full w-full object-contain p-1" />
                  </Link>
                ))}
              </div>
            </div>
          )}
          {(p.tg || p.in) && (
            <div className="mt-5">
              {p.tg && <h2 className="font-display text-2xl font-bold uppercase text-lime">{p.tg}</h2>}
              {p.in && <p className="mt-2 text-sm leading-relaxed text-neutral-300">{p.in}</p>}
              <a href="#details" className="mt-2 inline-block text-sm font-semibold text-lime underline">See product details</a>
            </div>
          )}
        </div>
      </div>

        <aside className="lg:col-start-2 lg:row-start-1 lg:self-start">
          <div className="rounded-3xl border border-line bg-panel p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">{p.b}</span>
              {p.co && <span className="rounded-full border border-lime/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-lime">{p.co}</span>}
            </div>
            <div className="mt-4">
              {p.pr > 0 ? <p className="font-display text-5xl font-extrabold">€{p.pr.toFixed(2)}</p> : <p className="font-display text-3xl font-extrabold uppercase text-white">Price coming soon</p>}
            </div>
            <ul className="mt-4 space-y-3 border-y border-line py-4 text-sm text-neutral-300">
              <li className="flex items-center gap-3"><span className="text-lime"><TruckIcon /></span>Fast, tracked delivery</li>
              <li className="flex items-center gap-3"><span className="text-lime"><ReturnIcon /></span>30 days to return</li>
              <li className="flex items-center gap-3"><span className="text-lime"><ShieldIcon /></span>100% original product</li>
            </ul>
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">Size</p>
              {p.sz.length > 0
                ? <div className="mt-2 grid grid-cols-4 gap-2">{p.sz.map((s) => <span key={s} className="rounded-lg border border-line py-2 text-center text-sm">{s}</span>)}</div>
                : <p className="mt-2 rounded-lg border border-dashed border-line py-3 text-center text-sm text-muted">Sizes coming soon</p>}
            </div>
            {inStock
              ? <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-lime"><span className="h-2 w-2 rounded-full bg-lime" />In stock</p>
              : <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-neutral-400"><span className="h-2 w-2 rounded-full bg-neutral-500" />Out of stock</p>}
            {o?.affiliate_url && inStock
              ? <a href={`/go/${p.s}`} target="_blank" rel="sponsored nofollow noopener" className="mt-3 block w-full rounded-full bg-lime py-3.5 text-center text-sm font-extrabold uppercase tracking-wide text-black transition hover:bg-white">Buy now</a>
              : <button disabled className="mt-3 w-full cursor-not-allowed rounded-full bg-lime/30 py-3.5 text-sm font-extrabold uppercase tracking-wide text-lime/70">Add to bag</button>}
            <div className="mt-3 flex justify-center"><FavButton slug={p.s} label className="rounded-full border border-line px-5 py-2.5 hover:border-lime" /></div>
          </div>
        </aside>
      </div>

      <Rows rows={rows.filter(([, , items]) => items.length >= 3)} />

      <section id="details" className="mt-14 scroll-mt-40">
        <h2 className="font-display text-3xl font-extrabold uppercase">{p.n}</h2>
        {p.st && <p className="mt-1 text-sm text-muted">{p.st}</p>}
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            {p.tg && <h3 className="font-display text-2xl font-bold uppercase text-lime">{p.tg}</h3>}
            {p.in && <p className="mt-2 text-sm leading-relaxed text-neutral-300">{p.in}</p>}
          </div>
          {p.kb.length > 0 && (
            <ul className="space-y-3">
              {p.kb.map((k) => (
                <li key={k} className="flex gap-3 text-sm leading-snug text-neutral-300"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime text-black"><CheckIcon /></span><span>{k}</span></li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {p.gal.slice(0, 4).map((g) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={g} src={img(g, 500)} alt={p.n} loading="lazy" className="aspect-square w-full rounded-xl bg-white object-contain p-2" />
          ))}
        </div>
        <h3 className="font-display mt-10 text-2xl font-extrabold uppercase">Product details</h3>
        <dl className="mt-4 grid overflow-hidden rounded-2xl border border-line bg-panel sm:grid-cols-2">
          {table.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 border-b border-line px-5 py-3 text-sm last:border-0 sm:[&:nth-last-child(2)]:border-0"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
          ))}
        </dl>
      </section>

      <Rows rows={extras.filter(([, , items]) => items.length >= 3)} />

      <nav aria-label="Related categories" className="mt-12 flex flex-wrap gap-2">
        {[[catLabel(p.c), `/c/${p.c}`], [p.b, `/brand/${brandSlug(p.b)}`], [`${p.b} ${cat}`, `/c/${p.c}/${brandSlug(p.b)}`], ["All brands", "/brands"]].map(([t, h]) => (
          <Link key={h} href={h} className="rounded-full border border-line px-4 py-2 text-sm hover:border-lime">{t}</Link>
        ))}
      </nav>
    </div>
  );
}

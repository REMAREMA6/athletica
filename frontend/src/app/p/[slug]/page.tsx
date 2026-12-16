import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { brandSlug, catLabel, getProduct, img, options, pick } from "@/lib/data";
import { Gallery } from "@/components/Gallery";
import { FavButton } from "@/components/Fav";
import { ProductCard } from "@/components/ProductCard";
import { Row } from "@/components/Row";
import { CheckIcon, ReturnIcon, ShieldIcon, TruckIcon } from "@/components/Icons";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = getProduct((await params).slug);
  return { title: p?.n ?? "Product", description: p?.st };
}

export default async function Page({ params }: P) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const opts = options(p.pm, p.s);
  const aud = { aud: p.a };
  const same = pick({ ...aud, cat: p.c, brand: p.b }, 13).filter((c) => c.s !== p.s).slice(0, 12);
  const rivals = pick({ ...aud, cat: p.c }, 40).filter((c) => c.b !== p.b).slice(0, 12);
  const rows: [string, string, typeof same][] = [
    [`More ${p.b} ${catLabel(p.c).toLowerCase()}`, `/brand/${brandSlug(p.b)}`, same],
    [`Other brands’ ${catLabel(p.c).toLowerCase()}`, `/c/${p.c}`, rivals],
  ];
  const specs = Object.entries(p.td ?? {}).filter(([, v]) => v);
  return (
    <div className="container-x pt-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <Link href="/" className="hover:text-lime">Home</Link> / <Link href={`/c/${p.c}`} className="hover:text-lime">{catLabel(p.c)}</Link> / <Link href={`/brand/${brandSlug(p.b)}`} className="hover:text-lime">{p.b}</Link>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_340px]">
        <Gallery images={p.gal} alt={p.n} />

        <div className="min-w-0">
          <Link href={`/brand/${brandSlug(p.b)}`} className="text-xs font-bold uppercase tracking-[0.2em] text-lime">{p.b}</Link>
          <h1 className="font-display mt-2 text-4xl font-extrabold uppercase leading-[0.98] md:text-5xl">{p.n}</h1>
          <p className="mt-2 text-xs text-neutral-500">Ref: {p.i}</p>
          {p.st && <p className="mt-4 text-sm text-neutral-300">{p.st}</p>}

          {opts.length > 0 && (
            <div className="mt-6">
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
            <div className="mt-8">
              {p.tg && <h2 className="font-display text-2xl font-bold uppercase text-lime">{p.tg}</h2>}
              {p.in && <p className="mt-2 text-sm leading-relaxed text-neutral-300">{p.in}</p>}
            </div>
          )}
          {p.kb.length > 0 && (
            <ul className="mt-6 space-y-3">
              {p.kb.map((k) => (
                <li key={k} className="flex gap-3 text-sm leading-snug text-neutral-300"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime text-black"><CheckIcon /></span><span>{k}</span></li>
              ))}
            </ul>
          )}
        </div>

        <aside className="lg:sticky lg:top-40 lg:self-start">
          <div className="rounded-3xl border border-line bg-panel p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">{p.b}</span>
              {p.co && <span className="rounded-full border border-lime/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-lime">{p.co}</span>}
            </div>
            <div className="mt-4">
              {p.pr > 0 ? <p className="font-display text-5xl font-extrabold">€{p.pr.toFixed(2)}</p> : <p className="font-display text-3xl font-extrabold uppercase text-white">Price coming soon</p>}
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-lime"><span className="h-2 w-2 rounded-full bg-lime" />In stock</p>
            </div>
            {p.sz.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">Size</p>
                <div className="mt-2 grid grid-cols-4 gap-2">{p.sz.map((s) => <span key={s} className="rounded-lg border border-line py-2 text-center text-sm">{s}</span>)}</div>
              </div>
            )}
            <button disabled className="mt-6 w-full cursor-not-allowed rounded-full bg-lime/30 py-3.5 text-sm font-extrabold uppercase tracking-wide text-lime/70">Add to bag</button>
            <div className="mt-3 flex justify-center"><FavButton slug={p.s} label className="rounded-full border border-line px-5 py-2.5 hover:border-lime" /></div>
            <ul className="mt-6 space-y-3 border-t border-line pt-5 text-sm text-neutral-300">
              <li className="flex items-center gap-3"><span className="text-lime"><TruckIcon /></span>Fast, tracked delivery</li>
              <li className="flex items-center gap-3"><span className="text-lime"><ReturnIcon /></span>30 days to return</li>
              <li className="flex items-center gap-3"><span className="text-lime"><ShieldIcon /></span>100% original product</li>
            </ul>
          </div>
        </aside>
      </div>

      {specs.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl font-extrabold uppercase">Product details</h2>
          <dl className="mt-4 grid overflow-hidden rounded-2xl border border-line bg-panel sm:grid-cols-2">
            {[["Brand", p.b], ["Category", catLabel(p.c)], ["Colour", p.cl], ["Gender", p.g], ["Traction", p.tr], ...specs.map(([k, v]) => [k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), v] as [string, string])]
              .filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 border-b border-line px-5 py-3 text-sm last:border-0 sm:[&:nth-last-child(2)]:border-0"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
              ))}
          </dl>
        </section>
      )}

      <div className="-mx-[clamp(14px,3vw,32px)]">
        {rows.map(([t, more, items]) => items.length < 3 ? null : (
          <Row key={t} title={t} more={more}>
            {items.map((it) => <div key={it.s} className="w-[44vw] shrink-0 snap-start sm:w-[230px]"><ProductCard p={it} /></div>)}
          </Row>
        ))}
      </div>
    </div>
  );
}

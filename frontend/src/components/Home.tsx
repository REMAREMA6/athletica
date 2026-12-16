import Link from "next/link";
import { CATEGORIES, brands, brandSlug, find, img, pick, type Card, type Filters } from "@/lib/data";
import { Hero, type Slide } from "./Hero";
import { Row } from "./Row";
import { ProductCard } from "./ProductCard";
import { ArrowRight, ReturnIcon, ShieldIcon, TruckIcon } from "./Icons";

export function Home({ kids = false }: { kids?: boolean }) {
  const aud: Filters = { aud: kids ? "k" : "a" };
  const q = kids ? "?a=k" : "";
  const hero = (re: RegExp, f: Filters = {}) => find(re, { ...aud, ...f }) ?? pick({ ...aud, cat: "boots" }, 1)[0];
  const a = hero(/predator/i, { cat: "boots" }), n = hero(/mercurial/i, { cat: "boots" }), p = hero(/future|ultra/i, { cat: "boots" });
  const slides: Slide[] = [
    { kicker: kids ? "Kids’ boots" : "New season", title: "Own\nthe pitch", text: "Boots built for control and pace from the biggest brands in football.", cta: "Shop boots", href: `/c/boots${q}`, image: img(a.m, 1000) },
    { kicker: "Speed", title: "Born\nto fly", text: "Lightweight, explosive and made for the fastest players on the pitch.", cta: "Shop Nike", href: "/brand/nike", image: img(n.m, 1000) },
    { kicker: "Precision", title: "Play\nit sharp", text: "Fresh Puma boots with a touch that wins matches.", cta: "Shop Puma", href: "/brand/puma", image: img(p.m, 1000) },
  ];
  const brandTiles = ["adidas", "Nike", "Puma"].map((b) => ({ b, item: find(/./, { ...aud, brand: b, cat: "boots" }) ?? find(/./, { brand: b }) })).filter((x) => x.item) as { b: string; item: Card }[];
  const catTiles = CATEGORIES.filter((c) => ["boots", "jerseys", "goalkeeper-gloves", "balls", "apparel", "accessories"].includes(c.slug));

  const rows: [string, string, Filters][] = [
    ["Boots", `/c/boots${q}`, { cat: "boots" }],
    ["Jerseys", `/c/jerseys${q}`, { cat: "jerseys" }],
    ["adidas", "/brand/adidas", { brand: "adidas" }],
    ["Goalkeeper Gloves", `/c/goalkeeper-gloves${q}`, { cat: "goalkeeper-gloves" }],
    ["Nike", "/brand/nike", { brand: "Nike" }],
    ["Balls", `/c/balls${q}`, { cat: "balls" }],
    ["Apparel", `/c/apparel${q}`, { cat: "apparel" }],
    ["Puma", "/brand/puma", { brand: "Puma" }],
  ];
  const ROW = (t: string, more: string, f: Filters, off = 0) => {
    const items = pick({ ...aud, ...f }, 12, off);
    return items.length < 4 ? null : (
      <Row key={t + off} title={t} more={more}>
        {items.map((it) => <div key={it.s} className="w-[44vw] shrink-0 snap-start sm:w-[230px] lg:w-[238px]"><ProductCard p={it} /></div>)}
      </Row>
    );
  };

  return (
    <>
      <Hero slides={slides} />
      <section className="container-x mt-8 grid gap-3 sm:grid-cols-3">
        {[[TruckIcon, "Fast delivery", "Quick, tracked shipping"], [ReturnIcon, "Easy returns", "30 days to change your mind"], [ShieldIcon, "Original products", "Straight from the brands"]].map(([I, t, d]) => {
          const Icon = I as typeof TruckIcon;
          return <div key={t as string} className="flex items-center gap-4 rounded-2xl border border-line bg-panel px-5 py-4"><span className="grid h-11 w-11 place-items-center rounded-full bg-lime/10 text-lime"><Icon /></span><div><p className="text-sm font-bold">{t as string}</p><p className="text-xs text-muted">{d as string}</p></div></div>;
        })}
      </section>

      <section className="container-x mt-12 grid gap-4 md:grid-cols-3">
        {brandTiles.map(({ b, item }) => (
          <Link key={b} href={`/brand/${brandSlug(b)}`} className="group focus-ring relative overflow-hidden rounded-3xl border border-line bg-panel transition hover:border-lime">
            <div className="aspect-[16/10] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(item.m, 700)} alt="" loading="lazy" className="h-full w-full object-contain p-6 transition duration-500 group-hover:scale-105" />
            </div>
            <div className="flex items-center justify-between px-6 py-4">
              <span className="font-display text-3xl font-extrabold uppercase">{b}</span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-lime text-black transition group-hover:translate-x-1"><ArrowRight /></span>
            </div>
          </Link>
        ))}
      </section>

      {ROW(rows[0][0], rows[0][1], rows[0][2])}
      {ROW(rows[1][0], rows[1][1], rows[1][2])}

      <section className="container-x mt-14">
        <h2 className="font-display text-3xl font-extrabold uppercase md:text-4xl">Shop by category</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3">
          {catTiles.map((c) => {
            const it = pick({ ...aud, cat: c.slug }, 1)[0] ?? pick({ cat: c.slug }, 1)[0];
            return (
              <Link key={c.slug} href={`/c/${c.slug}${q}`} className="group focus-ring relative flex aspect-[4/3] items-end overflow-hidden rounded-3xl border border-line bg-white">
                {it && /* eslint-disable-next-line @next/next/no-img-element */ <img src={img(it.m, 700)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain px-8 pb-20 pt-6 transition duration-500 group-hover:scale-105" />}
                <div className="relative flex w-full items-center justify-between bg-gradient-to-t from-black/90 via-black/60 to-transparent px-5 pb-4 pt-10">
                  <span className="font-display text-2xl font-extrabold uppercase text-white md:text-3xl">{c.label}</span>
                  <span className="rounded-full bg-lime px-3 py-1 text-xs font-bold text-black opacity-0 transition group-hover:opacity-100">Shop</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {ROW(rows[2][0], rows[2][1], rows[2][2], 6)}
      {ROW(rows[3][0], rows[3][1], rows[3][2])}
      {ROW(rows[4][0], rows[4][1], rows[4][2], 6)}
      {ROW(rows[5][0], rows[5][1], rows[5][2])}
      {ROW(rows[6][0], rows[6][1], rows[6][2])}
      {ROW(rows[7][0], rows[7][1], rows[7][2], 6)}

      <section className="container-x mt-16">
        <div className="relative overflow-hidden rounded-3xl bg-lime p-8 text-black md:p-14">
          <div className="max-w-xl">
            <h2 className="font-display text-5xl font-extrabold uppercase leading-[0.95] md:text-6xl">Find your brand</h2>
            <p className="mt-3 text-sm font-medium md:text-base">From {brands.length}+ brands — adidas, Nike, Puma and the specialists in between.</p>
            <Link href="/brands" className="focus-ring mt-6 inline-flex rounded-full bg-black px-7 py-3 text-sm font-extrabold uppercase tracking-wide text-lime transition hover:bg-neutral-800">All brands</Link>
          </div>
          <div className="font-display pointer-events-none absolute -bottom-10 right-4 hidden select-none text-[220px] font-extrabold uppercase leading-none text-black/10 md:block">A</div>
        </div>
      </section>
    </>
  );
}

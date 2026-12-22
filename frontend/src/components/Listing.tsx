import Link from "next/link";
import { query, PAGE_SIZE, type Filters } from "@/lib/data";
import { loadStore } from "@/lib/store";
import { ProductCard } from "./ProductCard";
import { SWATCH, cap, href } from "@/lib/format";
import { CheckIcon, ChevronLeft, ChevronRight } from "./Icons";
import { FilterProvider, FilterButton, FilterPanel } from "./FilterShell";

type Props = { base: string; fixed: Filters; sp: Record<string, string | undefined>; title: string; intro?: string; crumbs: [string, string?][]; hide?: string[]; brandHref?: (b: string) => string };

const SORTS = [["", "Featured"], ["az", "Name A–Z"], ["za", "Name Z–A"]] as const;

type K = "brand" | "model" | "sub" | "color";

export async function Listing({ base, fixed, sp, title, intro, crumbs, hide = [], brandHref }: Props) {
  const cur = { brand: sp.brand, model: sp.model, sub: sp.sub, color: sp.color, a: sp.a, sort: sp.sort, q: sp.q };
  // choosing a new brand or model resets the levels below it, so the lists always depend on what was picked above
  const filters: Filters = { ...fixed, brand: fixed.brand ?? cur.brand, model: cur.model, sub: cur.model ? cur.sub : undefined, color: cur.color, aud: cur.a === "k" ? "k" : cur.a === "a" ? "a" : fixed.aud, q: fixed.q ?? cur.q, sort: cur.sort, page: Number(sp.page) || 1 };
  await loadStore();
  const r = query(filters);
  const link = (over: Record<string, string | number | undefined>) => href(base, { ...cur, ...over, page: over.page as number | undefined });
  const activeCount = [fixed.brand ? undefined : cur.brand, cur.model, cur.sub, cur.color].filter(Boolean).length;
  const reset = (k: K): Record<string, undefined> => (k === "brand" ? { model: undefined, sub: undefined } : k === "model" ? { sub: undefined } : {}) as Record<string, undefined>;

  const Group = ({ name, k, rows, swatch }: { name: string; k: K; rows: [string, number][]; swatch?: boolean }) =>
    rows.length === 0 || hide.includes(k) ? null : (
      <details open className="group border-b border-line py-4" data-filter-group={k}>
        <summary className="flex cursor-pointer list-none items-center justify-between font-display text-lg font-bold uppercase tracking-wide">{name}<span className="text-lime transition group-open:rotate-45">+</span></summary>
        {swatch ? (
          <div className="mt-3 flex flex-wrap gap-2.5">
            {rows.map(([v]) => (
              <Link key={v} href={link({ [k]: cur[k] === v ? undefined : v })} aria-label={cap(v)} title={cap(v)}
                className={`focus-ring grid h-8 w-8 place-items-center rounded-full border-2 transition ${cur[k] === v ? "border-lime scale-110" : "border-line hover:border-neutral-500"}`}
                style={{ background: SWATCH[v] ?? "#444" }}>
                {cur[k] === v && <span className={v === "white" || v === "yellow" || v === "silver" ? "text-black" : "text-white"}><CheckIcon /></span>}
              </Link>
            ))}
          </div>
        ) : (
          <ul className="no-scrollbar mt-2 max-h-60 space-y-0.5 overflow-y-auto pr-1">
            {rows.map(([v, n]) => (
              <li key={v}>
                <Link href={k === "brand" && brandHref ? brandHref(v) : link({ ...reset(k), [k]: cur[k] === v ? undefined : v })} className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition hover:bg-white/5 ${cur[k] === v ? "text-lime" : "text-neutral-300"}`}>
                  <span className={`grid h-4 w-4 place-items-center rounded border ${cur[k] === v ? "border-lime bg-lime text-black" : "border-neutral-600"}`}>{cur[k] === v && <CheckIcon />}</span>
                  <span className="flex-1">{v}</span><span className="text-xs text-neutral-600">{n}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </details>
    );

  const sortLabel = SORTS.find(([v]) => v === (cur.sort ?? ""))?.[1] ?? "Featured";
  const sortMenu = (
    <details className="group relative" data-sort>
      <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-3 rounded-full border border-line bg-panel px-4 py-2 text-sm font-semibold">
        <span><span className="text-neutral-500">Sort: </span>{sortLabel}</span><span className="transition group-open:rotate-180">▾</span>
      </summary>
      <ul className="absolute right-0 z-30 mt-2 min-w-44 overflow-hidden rounded-2xl border border-line bg-panel py-1 shadow-xl">
        {SORTS.map(([v, l]) => (
          <li key={v}><Link href={link({ sort: v || undefined })} className={`block px-4 py-2 text-sm hover:bg-white/5 ${(cur.sort ?? "") === v ? "text-lime" : "text-neutral-300"}`}>{l}</Link></li>
        ))}
      </ul>
    </details>
  );

  return (
    <FilterProvider><div className="container-x pt-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <Link href="/" className="hover:text-lime">Home</Link>
        {crumbs.map(([t, h]) => (<span key={t}> / {h ? <Link href={h} className="hover:text-lime">{t}</Link> : <span className="text-neutral-300">{t}</span>}</span>))}
      </nav>
      <div className="mt-4">
        <h1 className="font-display text-4xl font-extrabold uppercase leading-none md:text-6xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{intro}</p>}
      </div>

      <div className="sticky top-0 z-40 mt-5 flex items-center justify-between gap-3 border-y border-line bg-ink py-3 lg:static lg:border-0 lg:py-0">
        <p className="text-sm font-semibold text-neutral-300" data-count>{r.total.toLocaleString()} products</p>
        <div className="flex items-center gap-2">
          <FilterButton active={activeCount} />
          {sortMenu}
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-40 lg:self-start">
          <FilterPanel count={`${r.total.toLocaleString()} products`}>
            <div className="mt-2" data-filters>
              {activeCount > 0 && <Link href={href(base, { a: cur.a, q: cur.q })} className="mb-1 inline-block text-xs font-semibold text-lime">Clear filters ({activeCount})</Link>}
              <Group name="Brand" k="brand" rows={r.facets.brand} />
              <Group name="Model" k="model" rows={r.facets.model} />
              <Group name="Sub-model" k="sub" rows={r.facets.sub} />
              <Group name="Colour" k="color" rows={r.facets.color} swatch />
            </div>
          </FilterPanel>
        </aside>
        <div>
          {r.items.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line p-16 text-center">
              <p className="font-display text-3xl font-bold uppercase">No products found</p>
              <p className="mt-2 text-sm text-muted">Try removing a filter or searching for something else.</p>
              <Link href={base} className="mt-6 inline-block rounded-full bg-lime px-6 py-2.5 text-sm font-bold text-black">Reset</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
              {r.items.map((p, n) => <ProductCard key={p.s} p={p} priority={n < 4} />)}
            </div>
          )}
          {r.pages > 1 && (
            <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-2">
              {r.page > 1 && <Link href={link({ page: r.page - 1 })} aria-label="Previous page" className="grid h-10 w-10 place-items-center rounded-full border border-line hover:border-lime hover:text-lime"><ChevronLeft /></Link>}
              {pageWindow(r.page, r.pages).map((n, k) => n === 0 ? <span key={k} className="px-1 text-neutral-600">…</span> : (
                <Link key={n} href={link({ page: n })} aria-current={n === r.page ? "page" : undefined} className={`grid h-10 min-w-10 place-items-center rounded-full px-3 text-sm font-semibold transition ${n === r.page ? "bg-lime text-black" : "border border-line hover:border-lime hover:text-lime"}`}>{n}</Link>
              ))}
              {r.page < r.pages && <Link href={link({ page: r.page + 1 })} aria-label="Next page" className="grid h-10 w-10 place-items-center rounded-full border border-line hover:border-lime hover:text-lime"><ChevronRight /></Link>}
            </nav>
          )}
          <p className="mt-4 text-center text-xs text-neutral-600">Showing {(r.page - 1) * PAGE_SIZE + 1}–{Math.min(r.total, r.page * PAGE_SIZE)} of {r.total.toLocaleString()}</p>
        </div>
      </div>
    </div></FilterProvider>
  );
}

function pageWindow(p: number, n: number): number[] {
  const s = new Set([1, n, p - 1, p, p + 1].filter((x) => x >= 1 && x <= n));
  const a = [...s].sort((x, y) => x - y);
  const out: number[] = [];
  a.forEach((x, i) => { if (i && x - a[i - 1] > 1) out.push(0); out.push(x); });
  return out;
}

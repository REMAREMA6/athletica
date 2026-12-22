import Link from "next/link";
import { allCards, CATEGORIES, img, productFor, query } from "@/lib/data";
import { getSaved } from "@/lib/office";
import { changeMany, restoreProduct } from "./product-actions";
import { Notice } from "./Notice";
import { ProductForm } from "./ProductForm";
import { button, card, input, plain } from "./ui";

type Props = { q?: string; cat?: string; brand?: string; page?: string; p?: string; new?: string; view?: string; count?: string; saved?: string; error?: string };

export async function Products({ q, cat, brand, page, p: slug, new: adding, view, count, saved, error }: Props) {
  const { products } = await getSaved(true);
  const all = allCards(products);
  const brandNames = [...new Set(all.map((c) => c.b))].filter(Boolean).sort();

  if (adding) return <ProductForm product={null} brandNames={brandNames} saved={saved} error={error} />;
  if (slug) {
    const o = products.find((x) => x.slug === slug);
    const product = productFor(slug, o);
    if (product) return <ProductForm slug={slug} product={product} o={o} brandNames={brandNames} saved={saved} error={error} />;
  }

  if (view === "deleted") {
    const gone = products.filter((x) => x.deleted);
    return (
      <div className="max-w-xl space-y-4">
        <Link href="/office" className={plain}>← All products</Link>
        <Notice saved={saved} error={error} />
        {!gone.length && <p className="text-sm text-muted">Nothing is deleted.</p>}
        <ul className="divide-y divide-line">
          {gone.map((x) => (
            <li key={x.slug} className="flex items-center justify-between gap-4 py-3 text-sm">
              <span>{productFor(x.slug, { ...x, deleted: false })?.n ?? x.slug}</span>
              <form action={restoreProduct}><input type="hidden" name="slug" value={x.slug} /><button className="text-lime underline">Bring back</button></form>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const r = query({ q, cat, brand, page: Number(page) || 1 }, all);
  const href = (n: number) => `/office?${new URLSearchParams({ ...(q && { q }), ...(cat && { cat }), ...(brand && { brand }), page: String(n) })}`;
  const state = new Map(products.map((x) => [x.slug, x]));

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/office?new=1" className={button}>Add product</Link>
        <Link href="/office?view=deleted" className={plain}>Deleted products</Link>
      </div>
      <form action="/office" className="flex flex-wrap gap-3">
        <input name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" className={`${input} max-w-md`} />
        <select name="cat" defaultValue={cat ?? ""} aria-label="Category" className={`${input} max-w-56`}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
        </select>
        <select name="brand" defaultValue={brand ?? ""} aria-label="Brand" className={`${input} max-w-56`}>
          <option value="">All brands</option>
          {brandNames.map((b) => <option key={b}>{b}</option>)}
        </select>
        <button className={button}>Search</button>
      </form>
      <Notice saved={saved} error={error} count={count} />
      <p className="text-sm text-muted">{r.total} products</p>

      {r.total > 0 && (
        <form action={changeMany} key={JSON.stringify([q, cat, brand, page, count])} className="space-y-4">
          <input type="hidden" name="was_q" value={q ?? ""} />
          <input type="hidden" name="was_cat" value={cat ?? ""} />
          <input type="hidden" name="was_brand" value={brand ?? ""} />
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {r.items.map((c) => (
              <li key={c.s} className="flex items-center gap-3 px-4 py-2">
                <input type="checkbox" name="slug" value={c.s} aria-label={`Tick ${c.n}`} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(c.m, 100)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg bg-white object-contain" />
                <Link href={`/office?p=${c.s}`} className="min-w-0 flex-1 text-sm hover:text-lime">
                  {c.n} <span className="text-muted">· {c.cl}</span>
                  <span className="block text-xs text-muted">{c.b}{c.pr ? ` · €${c.pr.toFixed(2)}` : ""}{state.get(c.s)?.hidden ? " · Hidden" : ""}{state.get(c.s)?.in_stock === false ? " · Out of stock" : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-4 text-sm">
            {r.page > 1 && <Link href={href(r.page - 1)} className={plain}>Previous</Link>}
            <span>Page {r.page} of {r.pages}</span>
            {r.page < r.pages && <Link href={href(r.page + 1)} className={plain}>Next</Link>}
          </div>
          <fieldset className={`max-w-xl ${card}`}>
            <legend className="px-2 text-sm font-bold">Change many at once</legend>
            {(q || cat || brand) && <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="all" />All {r.total} products found, not only the ticked ones</label>}
            <label className="block text-sm">What to do
              <select name="action" required defaultValue="" className={input}>
                <option value="" disabled>Choose one</option>
                <option value="price">Set price</option>
                <option value="category">Move to category</option>
                <option value="brand">Change brand</option>
                <option value="hide">Hide</option>
                <option value="show">Show</option>
                <option value="out">Mark out of stock</option>
                <option value="in">Mark in stock</option>
                <option value="delete">Delete</option>
              </select>
            </label>
            <label className="block text-sm">New price or brand<input name="value" className={input} /></label>
            <label className="block text-sm">New category
              <select name="to_category" defaultValue="" className={input}>
                <option value="">—</option>
                {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="sure" />Yes, delete (only needed for Delete)</label>
            <button className={button}>Apply</button>
          </fieldset>
        </form>
      )}
    </>
  );
}

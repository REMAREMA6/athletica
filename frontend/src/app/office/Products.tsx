import Link from "next/link";
import { catalog, getProduct, query } from "@/lib/data";
import { getSaved } from "@/lib/office";
import { save } from "./actions";
import { Notice } from "./Notice";
import { button, card, input } from "./ui";

export async function Products({ q, slug, saved, error }: { q?: string; slug?: string; saved?: string; error?: string }) {
  const product = slug ? getProduct(slug) : null;
  const o = product ? (await getSaved(true)).products.find((x) => x.slug === slug) : undefined;
  const results = q ? query({ q }, catalog).items : [];

  return (
    <>
      <form action="/office" className="flex gap-3">
        <input name="q" defaultValue={q} placeholder="Search a product to change" aria-label="Search products" className={`${input} max-w-md`} />
        <button className={button}>Search</button>
      </form>

      {q && (results.length ? (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {results.map((c) => <li key={c.s}><Link href={`/office?p=${c.s}`} className="block px-4 py-3 text-sm hover:text-lime">{c.n} <span className="text-muted">· {c.cl}</span></Link></li>)}
        </ul>
      ) : <p className="text-sm text-muted">No product matches.</p>)}

      {product && (
        <form action={save} key={slug} className={`max-w-md ${card}`}>
          <h2 className="font-bold">{product.n} <span className="text-muted">· {product.cl}</span></h2>
          <Notice saved={saved} error={error} />
          <input type="hidden" name="slug" value={slug} />
          <label className="block text-sm">Price (€)<input name="price" type="number" step="0.01" min="0" defaultValue={o?.price ?? ""} className={input} /></label>
          <label className="block text-sm">Sizes, separated by commas<input name="sizes" defaultValue={(o?.sizes ?? product.sz).join(", ")} placeholder="39, 40, 41" className={input} /></label>
          <label className="block text-sm">Affiliate link (adds a “Buy now” button)<input name="affiliate_url" type="url" defaultValue={o?.affiliate_url ?? ""} placeholder="https://…" className={input} /></label>
          <label className="flex items-center gap-3 text-sm"><input name="in_stock" type="checkbox" defaultChecked={o?.in_stock ?? true} />In stock</label>
          <label className="flex items-center gap-3 text-sm"><input name="hidden" type="checkbox" defaultChecked={o?.hidden ?? false} />Hide this product from the store</label>
          <button className={button}>Save</button>
          <Link href={`/p/${slug}`} className="ml-4 text-sm text-lime underline">View on the store</Link>
        </form>
      )}
    </>
  );
}

import Link from "next/link";
import { CATEGORIES, img, type Product } from "@/lib/data";
import type { Override } from "@/lib/office";
import { deleteProduct, saveProduct } from "./product-actions";
import { Notice } from "./Notice";
import { PictureInput } from "./PictureInput";
import { button, card, input, plain } from "./ui";

export function ProductForm({ slug, product, o, brandNames, saved, error }: {
  slug?: string; product: Product | null; o?: Override; brandNames: string[]; saved?: string; error?: string;
}) {
  const gal = product?.gal ?? [];
  return (
    <div className="max-w-xl space-y-4">
      <Link href="/office" className={plain}>← All products</Link>
      <form action={saveProduct} key={`${slug}${JSON.stringify([product, o])}`} className={card}>
        <h2 className="font-bold">{product ? product.n : "Add a new product"}</h2>
        <Notice saved={saved} error={error} />
        <input type="hidden" name="slug" value={slug ?? ""} />
        <label className="block text-sm">Name<input name="name" required defaultValue={product?.n} className={input} /></label>
        <label className="block text-sm">Brand<input name="brand" required list="brands" defaultValue={product?.b} className={input} /></label>
        <datalist id="brands">{brandNames.map((b) => <option key={b} value={b} />)}</datalist>
        <label className="block text-sm">Category
          <select name="category" required defaultValue={product?.c ?? ""} className={input}>
            <option value="" disabled>Choose one</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm">Colour<input name="colour" defaultValue={product?.cl} className={input} /></label>
          <label className="block text-sm">Gender
            <select name="gender" defaultValue={product?.g ?? "Unisex"} className={input}>
              {[...new Set(["Unisex", "Men", "Women", ...(product?.g ? [product.g] : [])])].map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <label className="block text-sm">Age
            <select name="age" defaultValue={product?.a ?? "a"} className={input}><option value="a">Adults</option><option value="k">Kids</option></select>
          </label>
        </div>
        <label className="block text-sm">Short description<textarea name="short" rows={2} defaultValue={product?.st} className={input} /></label>
        <label className="block text-sm">Headline<input name="headline" defaultValue={product?.tg} className={input} /></label>
        <label className="block text-sm">Description<textarea name="description" rows={5} defaultValue={product?.in} className={input} /></label>

        <fieldset className="space-y-3">
          <legend className="text-sm font-bold">Pictures</legend>
          {gal.length > 0 && (
            <ul className="grid grid-cols-3 gap-3">
              {gal.map((g, i) => (
                <li key={g} className="space-y-1 text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(g, 300)} alt="" className="aspect-square w-full rounded-lg bg-white object-contain" />
                  <input type="hidden" name="gal" value={g} />
                  <label className="flex gap-2"><input type="radio" name="main" value={g} defaultChecked={i === 0} />Main</label>
                  <label className="flex gap-2"><input type="checkbox" name="remove" value={g} />Remove</label>
                </li>
              ))}
            </ul>
          )}
          <PictureInput />
          <label className="block text-sm">Or paste picture addresses, one per line<textarea name="addresses" rows={2} placeholder="https://…" className={input} /></label>
        </fieldset>

        <label className="block text-sm">Price (€)<input name="price" type="number" step="0.01" min="0" defaultValue={o?.price ?? ""} className={input} /></label>
        <label className="block text-sm">Sizes, separated by commas<input name="sizes" defaultValue={(o?.sizes ?? product?.sz ?? []).join(", ")} placeholder="39, 40, 41" className={input} /></label>
        <label className="block text-sm">Affiliate link (adds a “Buy now” button)<input name="affiliate_url" type="url" defaultValue={o?.affiliate_url ?? ""} placeholder="https://…" className={input} /></label>
        <label className="flex items-center gap-3 text-sm"><input name="in_stock" type="checkbox" defaultChecked={o?.in_stock ?? true} />In stock</label>
        <label className="flex items-center gap-3 text-sm"><input name="hidden" type="checkbox" defaultChecked={o?.hidden ?? false} />Hide this product from the store</label>
        <button className={button}>Save</button>
        {slug && <Link href={`/p/${slug}`} className="ml-4 text-sm text-lime underline">View on the store</Link>}
      </form>

      {slug && (
        <form action={deleteProduct} className={card}>
          <input type="hidden" name="slug" value={slug} />
          <label className="flex items-center gap-3 text-sm"><input name="sure" type="checkbox" />Yes, delete this product</label>
          <button className="rounded-full border border-red-400 px-6 py-2.5 text-sm font-bold uppercase text-red-400">Delete product</button>
        </form>
      )}
    </div>
  );
}

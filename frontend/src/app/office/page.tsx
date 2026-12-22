import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getProduct, query } from "@/lib/data";
import { getOverride, officeReady } from "@/lib/office";
import { login, logout, save } from "./actions";

export const metadata: Metadata = { title: "Office", robots: { index: false, follow: false } };

type P = { searchParams: Promise<{ q?: string; p?: string; saved?: string; error?: string }> };
const input = "mt-1 w-full rounded-xl border border-line bg-panel px-4 py-3 text-sm";
const button = "rounded-full bg-lime px-6 py-3 text-sm font-extrabold uppercase text-black";

export default async function Office({ searchParams }: P) {
  const { q, p: slug, saved, error } = await searchParams;
  const signedIn = Boolean((await cookies()).get("office_token"));

  if (!officeReady)
    return <div className="container-x py-10"><h1 className="font-display text-3xl font-extrabold uppercase">Office</h1><p className="mt-3 text-sm text-muted">The office is not connected to a database yet.</p></div>;

  if (!signedIn)
    return (
      <form action={login} className="container-x max-w-sm space-y-4 py-10">
        <h1 className="font-display text-3xl font-extrabold uppercase">Office sign in</h1>
        {error && <p role="alert" className="text-sm text-red-400">That email and password did not work.</p>}
        <label className="block text-sm">Email<input name="email" type="email" required className={input} /></label>
        <label className="block text-sm">Password<input name="password" type="password" required className={input} /></label>
        <button className={button}>Sign in</button>
      </form>
    );

  const product = slug ? getProduct(slug) : null;
  const o = product ? await getOverride(slug!, true) : null;
  const results = q ? query({ q }).items : [];

  return (
    <div className="container-x space-y-8 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-extrabold uppercase">Office: products</h1>
        <form action={logout}><button className="text-sm text-muted underline">Sign out</button></form>
      </div>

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
        <form action={save} key={slug} className="max-w-md space-y-4 rounded-3xl border border-line bg-panel p-6">
          <h2 className="font-bold">{product.n} <span className="text-muted">· {product.cl}</span></h2>
          {saved && <p role="status" className="text-sm text-lime">Saved. The store shows it within a minute.</p>}
          {error === "save" && <p role="alert" className="text-sm text-red-400">Not saved. Sign out, sign in again and retry.</p>}
          <input type="hidden" name="slug" value={slug} />
          <label className="block text-sm">Price (€)<input name="price" type="number" step="0.01" min="0" defaultValue={o?.price ?? ""} className={input} /></label>
          <label className="block text-sm">Sizes, separated by commas<input name="sizes" defaultValue={(o?.sizes ?? product.sz).join(", ")} placeholder="39, 40, 41" className={input} /></label>
          <label className="flex items-center gap-3 text-sm"><input name="in_stock" type="checkbox" defaultChecked={o?.in_stock ?? true} />In stock</label>
          <label className="flex items-center gap-3 text-sm"><input name="hidden" type="checkbox" defaultChecked={o?.hidden ?? false} />Hide this product page</label>
          <button className={button}>Save</button>
          <Link href={`/p/${slug}`} className="ml-4 text-sm text-lime underline">View on the store</Link>
        </form>
      )}
    </div>
  );
}

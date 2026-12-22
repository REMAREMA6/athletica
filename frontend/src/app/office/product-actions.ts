"use server";

import { redirect } from "next/navigation";
import { allCards, brandSlug, CATEGORIES, getProduct, productFor, query, type Details } from "@/lib/data";
import { getSaved, saveImage, saveMany, saveOverride, type Bulk } from "@/lib/office";
import { done, isPhoto, mustBeSignedIn, text } from "./shared";

// Text boxes send Windows line endings; the product files do not have them.
const lines = (form: FormData, name: string) => text(form, name).replace(/\r\n/g, "\n");
const category = (v: string) => CATEGORIES.find((c) => c.slug === v)?.slug;

/** The picture type from its first bytes, so only real pictures are kept. */
function pictureType(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(1, 4).toString() === "PNG") return "image/png";
  if (b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

/** The pictures kept, main one first, then added addresses and uploads. */
async function pictures(form: FormData, back: string): Promise<string[]> {
  const kept = form.getAll("gal").map(String).filter((g) => !form.getAll("remove").includes(g));
  const added = text(form, "addresses").split(/\s+/).filter(Boolean);
  if (added.some((a) => !isPhoto(a))) redirect(`/office?${back}&error=link`);
  for (const file of form.getAll("files")) {
    if (!(file instanceof File) || !file.size) continue;
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = pictureType(bytes);
    if (!type) redirect(`/office?${back}&error=picture`);
    const address = await saveImage(type, bytes);
    if (!address) redirect(`/office?${back}&error=save`);
    added.push(address);
  }
  const all = [...new Set([...kept, ...added])];
  const main = text(form, "main");
  return all.includes(main) ? [main, ...all.filter((g) => g !== main)] : all;
}

/** Adds a product or saves one. */
export async function saveProduct(form: FormData) {
  await mustBeSignedIn();
  const adding = !text(form, "slug");
  const saved = (await getSaved(true)).products;
  const old = saved.find((p) => p.slug === text(form, "slug"));
  let slug = text(form, "slug");
  const back = adding ? "new=1" : `p=${encodeURIComponent(slug)}`;
  if (!adding && !productFor(slug, old)) redirect("/office");

  const name = text(form, "name").slice(0, 200);
  const brand = text(form, "brand").slice(0, 60);
  const cat = category(text(form, "category"));
  if (!name || !brand || !cat) redirect(`/office?${back}&error=missing`);
  const link = text(form, "affiliate_url");
  if (link && !isPhoto(link)) redirect(`/office?${back}&error=link`);
  const gal = await pictures(form, back);
  if (!gal.length) redirect(`/office?${back}&error=nopicture`);

  const age = text(form, "age") === "k" ? "k" : "a";
  const all: Required<Details> = {
    n: name, b: brand, c: cat, cl: text(form, "colour").slice(0, 60), g: text(form, "gender") || "Unisex", a: age,
    st: lines(form, "short"), in: lines(form, "description"), tg: text(form, "headline"), gal,
  };
  if (adding) {
    const stem = brandSlug(`${name} ${all.cl}`) || "product";
    slug = stem;
    for (let i = 2; getProduct(slug) || saved.some((p) => p.slug === slug); i++) slug = `${stem}-${i}`;
  }
  // Keep only what differs from the product file.
  const base = getProduct(slug);
  const details = base
    ? (Object.fromEntries(Object.entries(all).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k as keyof Details]))) as Details)
    : all;

  const price = text(form, "price");
  const sizes = text(form, "sizes").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = await saveOverride({
    slug,
    price: price === "" ? null : Number(price),
    sizes: sizes.length ? sizes : null,
    in_stock: form.get("in_stock") === "on",
    hidden: form.get("hidden") === "on",
    affiliate_url: link || null,
    details: Object.keys(details).length ? details : null,
    is_new: old?.is_new ?? adding,
    deleted: false,
  });
  done(ok, `p=${encodeURIComponent(slug)}`);
}

export async function deleteProduct(form: FormData) {
  await mustBeSignedIn();
  const slug = text(form, "slug");
  if (form.get("sure") !== "on") redirect(`/office?p=${encodeURIComponent(slug)}&error=sure`);
  done(await saveMany([slug], { deleted: true }), "view=deleted");
}

export async function restoreProduct(form: FormData) {
  await mustBeSignedIn();
  done(await saveMany([text(form, "slug")], { deleted: false }), "view=deleted");
}

/** One change to the ticked products, or to every product the search found. */
export async function changeMany(form: FormData) {
  await mustBeSignedIn();
  const q = text(form, "was_q");
  const cat = text(form, "was_cat");
  const brand = text(form, "was_brand");
  const back = new URLSearchParams({ ...(q && { q }), ...(cat && { cat }), ...(brand && { brand }) }).toString();
  const known = allCards((await getSaved(true)).products);
  let slugs: string[];
  if (form.get("all") === "on") {
    // Without a search this would be the whole store, so that is refused.
    if (!q && !cat && !brand) redirect("/office?error=narrow");
    slugs = query({ q, cat, brand }, known, known.length).items.map((c) => c.s);
  } else {
    const ticked = new Set(form.getAll("slug").map(String));
    slugs = known.filter((c) => ticked.has(c.s)).map((c) => c.s);
  }
  if (!slugs.length) redirect(`/office?${back}&error=none`);

  const action = text(form, "action");
  const value = text(form, "value");
  const changes: Record<string, () => Bulk | null> = {
    hide: () => ({ hidden: true }),
    show: () => ({ hidden: false }),
    out: () => ({ in_stock: false }),
    in: () => ({ in_stock: true }),
    price: () => (Number(value) > 0 ? { price: Number(value) } : null),
    category: () => (category(text(form, "to_category")) ? { details: { c: text(form, "to_category") } } : null),
    brand: () => (value ? { details: { b: value.slice(0, 60) } } : null),
    delete: () => (form.get("sure") === "on" ? { deleted: true } : null),
  };
  const change = changes[action]?.();
  if (!change) redirect(`/office?${back}&error=${action === "delete" ? "sure" : "value"}`);
  done(await saveMany(slugs, change), `${back}${back ? "&" : ""}count=${slugs.length}`);
}

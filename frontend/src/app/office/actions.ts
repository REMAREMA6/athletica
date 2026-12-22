"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { checkPassword, newSession, saveOverride, saveSetting, SESSION_SECONDS, validSession } from "@/lib/office";
import { CATEGORIES, getProduct } from "@/lib/data";
import { BANNERS } from "@/lib/banners";

const COOKIE = "office_token";
const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
// Only links inside the store or secure web addresses, so nothing like "javascript:" reaches a page.
const isLink = (v: string) => /^\/(?![/\\])/.test(v) || /^https:\/\/\S+$/.test(v);
const isPhoto = (v: string) => /^https:\/\/\S+$/.test(v);

export async function login(form: FormData) {
  if (!checkPassword(String(form.get("password")))) {
    await new Promise((r) => setTimeout(r, 1000)); // slows down guessing
    redirect("/office?error=login");
  }
  (await cookies()).set(COOKIE, newSession(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/office", maxAge: SESSION_SECONDS });
  redirect("/office");
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/office" });
  redirect("/office");
}

async function mustBeSignedIn() {
  if (!validSession((await cookies()).get(COOKIE)?.value)) redirect("/office");
}

/** Shows the change on the whole store, then returns to the same office screen with the result. */
function done(ok: boolean, query: string): never {
  if (ok) {
    revalidateTag("office");
    revalidatePath("/", "layout");
  }
  redirect(`/office?${query}&${ok ? "saved=1" : "error=save"}`);
}

export async function save(form: FormData) {
  await mustBeSignedIn();
  const slug = String(form.get("slug"));
  if (!getProduct(slug)) redirect("/office");
  const back = `p=${encodeURIComponent(slug)}`;
  const price = text(form, "price");
  const sizes = text(form, "sizes").split(",").map((s) => s.trim()).filter(Boolean);
  const link = text(form, "affiliate_url");
  if (link && !isPhoto(link)) redirect(`/office?${back}&error=link`);
  done(await saveOverride({
    slug,
    price: price === "" ? null : Number(price),
    sizes: sizes.length ? sizes : null,
    in_stock: form.get("in_stock") === "on",
    hidden: form.get("hidden") === "on",
    affiliate_url: link || null,
  }), back);
}

export async function saveAnnouncement(form: FormData) {
  await mustBeSignedIn();
  const back = "tab=home&part=announcement";
  if (form.get("reset")) done(await saveSetting("announcement", null), back);
  const value = { text: text(form, "text"), button: text(form, "button"), href: text(form, "href") };
  if (value.href && !isLink(value.href)) redirect(`/office?${back}&error=link`);
  done(await saveSetting("announcement", value), back);
}

/** The top slides ("hero") or one row of banners. A row with an empty title is removed. */
export async function saveBanners(form: FormData) {
  await mustBeSignedIn();
  const part = text(form, "part");
  const hero = part === "hero";
  if (!hero && !(part in BANNERS)) redirect("/office?tab=home");
  const key = hero ? "hero" : `banners:${part}`;
  const back = `tab=home&part=${part}`;
  if (form.get("reset")) done(await saveSetting(key, null), back);
  const rows = [];
  for (let i = 0; form.has(`title_${i}`); i++) {
    const row = { title: text(form, `title_${i}`), href: text(form, `href_${i}`), photo: text(form, `photo_${i}`) };
    if (!row.title) continue;
    if (!isLink(row.href) || !isPhoto(row.photo)) redirect(`/office?${back}&error=link`);
    rows.push(hero ? { ...row, text: text(form, `text_${i}`), cta: text(form, `cta_${i}`) } : row);
  }
  if (!rows.length) redirect(`/office?${back}&error=empty`);
  done(await saveSetting(key, rows), back);
}

export async function saveCategories(form: FormData) {
  await mustBeSignedIn();
  const back = "tab=categories";
  if (form.get("reset")) done(await saveSetting("categories", null), back);
  done(await saveSetting("categories", CATEGORIES.map((c, i) => ({
    slug: c.slug,
    label: text(form, `label_${c.slug}`).slice(0, 40) || c.label,
    order: Number(text(form, `order_${c.slug}`)) || i + 1,
  }))), back);
}

"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, newSession, saveSetting, SESSION_SECONDS } from "@/lib/office";
import { CATEGORIES } from "@/lib/data";
import { BANNERS } from "@/lib/banners";
import { COOKIE, done, isLink, isPhoto, mustBeSignedIn, text } from "./shared";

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

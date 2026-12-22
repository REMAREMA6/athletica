"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveOverride, signIn } from "@/lib/office";
import { getProduct } from "@/lib/data";

const COOKIE = "office_token";

export async function login(form: FormData) {
  const s = await signIn(String(form.get("email")), String(form.get("password")));
  if (!s) redirect("/office?error=login");
  (await cookies()).set(COOKIE, s.token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/office", maxAge: s.maxAge });
  redirect("/office");
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/office" });
  redirect("/office");
}

export async function save(form: FormData) {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) redirect("/office");
  const slug = String(form.get("slug"));
  if (!getProduct(slug)) redirect("/office");
  const price = String(form.get("price")).trim();
  const sizes = String(form.get("sizes")).split(",").map((s) => s.trim()).filter(Boolean);
  const ok = await saveOverride(token, {
    slug,
    price: price === "" ? null : Number(price),
    sizes: sizes.length ? sizes : null,
    in_stock: form.get("in_stock") === "on",
    hidden: form.get("hidden") === "on",
  });
  if (ok) revalidatePath(`/p/${slug}`);
  redirect(`/office?p=${encodeURIComponent(slug)}&${ok ? "saved=1" : "error=save"}`);
}

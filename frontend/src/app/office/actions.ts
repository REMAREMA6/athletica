"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkPassword, newSession, saveOverride, SESSION_SECONDS, validSession } from "@/lib/office";
import { getProduct } from "@/lib/data";

const COOKIE = "office_token";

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

export async function save(form: FormData) {
  if (!validSession((await cookies()).get(COOKIE)?.value)) redirect("/office");
  const slug = String(form.get("slug"));
  if (!getProduct(slug)) redirect("/office");
  const price = String(form.get("price")).trim();
  const sizes = String(form.get("sizes")).split(",").map((s) => s.trim()).filter(Boolean);
  const ok = await saveOverride({
    slug,
    price: price === "" ? null : Number(price),
    sizes: sizes.length ? sizes : null,
    in_stock: form.get("in_stock") === "on",
    hidden: form.get("hidden") === "on",
  });
  if (ok) revalidatePath(`/p/${slug}`);
  redirect(`/office?p=${encodeURIComponent(slug)}&${ok ? "saved=1" : "error=save"}`);
}

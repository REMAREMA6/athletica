import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { validSession } from "@/lib/office";

export const COOKIE = "office_token";
// Set OFFICE_OPEN=1 to let anyone in without a password, only while the owner is testing. Remove it to lock again.
export const OPEN = process.env.OFFICE_OPEN === "1";
export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
// Only links inside the store or secure web addresses, so nothing like "javascript:" reaches a page.
export const isLink = (v: string) => /^\/(?![/\\])/.test(v) || /^https:\/\/\S+$/.test(v);
export const isPhoto = (v: string) => /^https:\/\/\S+$/.test(v);

export async function mustBeSignedIn() {
  if (!OPEN && !validSession((await cookies()).get(COOKIE)?.value)) redirect("/office");
}

/** Shows the change on the whole store, then returns to the same office screen with the result. */
export function done(ok: boolean, query: string): never {
  if (ok) {
    revalidateTag("office");
    revalidatePath("/", "layout");
  }
  redirect(`/office?${query}&${ok ? "saved=1" : "error=save"}`);
}

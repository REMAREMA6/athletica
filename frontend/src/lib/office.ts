import "server-only";

// What the office saves about a product. It sits on top of the files in data/.
export type Override = { slug: string; price: number | null; sizes: string[] | null; in_stock: boolean; hidden: boolean };

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_ANON_KEY;
export const officeReady = Boolean(URL_ && KEY);

/** Returns null when there is no database, no saved change, or the database does not answer. */
export async function getOverride(slug: string, fresh = false): Promise<Override | null> {
  if (!officeReady) return null;
  try {
    const res = await fetch(`${URL_}/rest/v1/office_products?slug=eq.${encodeURIComponent(slug)}&select=*`, {
      headers: { apikey: KEY!, Authorization: `Bearer ${KEY}` },
      signal: AbortSignal.timeout(3000),
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
    });
    if (!res.ok) return null;
    return ((await res.json()) as Override[])[0] ?? null;
  } catch {
    return null;
  }
}

export async function signIn(email: string, password: string): Promise<{ token: string; maxAge: number } | null> {
  const res = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const d = await res.json();
  return d.user?.app_metadata?.role === "admin" ? { token: d.access_token, maxAge: d.expires_in } : null;
}

/** The database checks the token and the admin role again, so a forged cookie cannot write. */
export async function saveOverride(token: string, row: Override): Promise<boolean> {
  const res = await fetch(`${URL_}/rest/v1/office_products?on_conflict=slug`, {
    method: "POST",
    headers: { apikey: KEY!, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ ...row, updated_at: new Date().toISOString() }),
    cache: "no-store",
  });
  return res.ok;
}

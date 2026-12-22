import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { unstable_cache } from "next/cache";
import postgres from "postgres";

// What the office saves about a product. It sits on top of the files in data/.
export type Override = { slug: string; price: number | null; sizes: string[] | null; in_stock: boolean; hidden: boolean };

const URL_ = process.env.DATABASE_URL;
const PASSWORD = process.env.OFFICE_PASSWORD;
export const officeReady = Boolean(URL_ && PASSWORD && PASSWORD.length >= 12);
export const SESSION_SECONDS = 60 * 60 * 8;

// prepare: false because Neon's pooled connection does not keep prepared statements.
const sql = URL_ ? postgres(URL_, { max: 1, prepare: false, connect_timeout: 5, idle_timeout: 20 }) : null;

async function read(slug: string): Promise<Override | null> {
  const rows = await sql!<Override[]>`
    select slug, price::float8 as price, sizes, in_stock, hidden from office_products where slug = ${slug}`;
  return rows[0] ?? null;
}

/** Returns null when there is no database, no saved change, or the database does not answer. */
export async function getOverride(slug: string, fresh = false): Promise<Override | null> {
  if (!sql) return null;
  try {
    // A failed read throws inside the cache, so it is never kept.
    return await (fresh ? read(slug) : unstable_cache(read, ["office"], { revalidate: 60 })(slug));
  } catch (e) {
    console.error("office: could not read", slug, e);
    return null;
  }
}

export async function saveOverride(o: Override): Promise<boolean> {
  if (!sql) return false;
  try {
    await sql`
      insert into office_products (slug, price, sizes, in_stock, hidden)
      values (${o.slug}, ${o.price}, ${o.sizes}, ${o.in_stock}, ${o.hidden})
      on conflict (slug) do update set
        price = excluded.price, sizes = excluded.sizes, in_stock = excluded.in_stock,
        hidden = excluded.hidden, updated_at = now()`;
    return true;
  } catch (e) {
    console.error("office: could not save", o.slug, e);
    return false;
  }
}

const sign = (value: string) => createHmac("sha256", PASSWORD!).update(value).digest("hex");
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));

export function checkPassword(given: string): boolean {
  return officeReady && same(given, PASSWORD!);
}

/** A session is its end time plus a signature. Changing the password ends every session. */
export function newSession(): string {
  const end = String(Date.now() + SESSION_SECONDS * 1000);
  return `${end}.${sign(`session:${end}`)}`;
}

export function validSession(token: string | undefined): boolean {
  if (!officeReady || !token) return false;
  const [end, mac] = token.split(".");
  return Number(end) > Date.now() && same(mac ?? "", sign(`session:${end}`));
}

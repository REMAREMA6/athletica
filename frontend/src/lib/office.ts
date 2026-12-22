import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { unstable_cache } from "next/cache";
import { gzipSync, gunzipSync } from "node:zlib";
import postgres from "postgres";
import type { Details, Saving } from "./data";

// What the office saves. It sits on top of the files in data/ and src/lib/banners.ts.
export type Override = Saving & { sizes: string[] | null; in_stock: boolean; affiliate_url: string | null };
export type Saved = { products: Override[]; settings: Record<string, unknown> };
export type ClickRow = { slug: string; total: number; week: number };

const URL_ = process.env.DATABASE_URL;
const PASSWORD = process.env.OFFICE_PASSWORD;
export const officeReady = Boolean(URL_ && PASSWORD && PASSWORD.length >= 12);
export const SESSION_SECONDS = 60 * 60 * 8;

// prepare: false because Neon's pooled connection does not keep prepared statements.
const sql = URL_ ? postgres(URL_, { max: 1, prepare: false, connect_timeout: 5, idle_timeout: 20 }) : null;

async function read(): Promise<Saved> {
  const products = await sql!<Override[]>`
    select slug, price::float8 as price, sizes, in_stock, hidden, affiliate_url, details, is_new, deleted
    from office_products order by updated_at`;
  const rows = await sql!<{ key: string; value: unknown }[]>`select key, value from office_settings`;
  return { products: [...products], settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}

// Kept compressed: Next does not cache more than 2MB, and bulk changes can cover thousands of products.
const cached = unstable_cache(async () => gzipSync(JSON.stringify(await read())).toString("base64"), ["office-v2"], { revalidate: 60, tags: ["office"] });

/** Empty when there is no database or it does not answer, so the store still loads. */
export async function getSaved(fresh = false): Promise<Saved> {
  if (sql) {
    try {
      // A failed read throws inside the cache, so it is never kept.
      return fresh ? await read() : JSON.parse(gunzipSync(Buffer.from(await cached(), "base64")).toString());
    } catch (e) {
      console.error("office: could not read", e);
    }
  }
  return { products: [], settings: {} };
}

async function write(what: string, run: () => Promise<unknown>): Promise<boolean> {
  if (!sql) return false;
  try {
    await run();
    return true;
  } catch (e) {
    console.error("office: could not save", what, e);
    return false;
  }
}

export const saveOverride = (o: Override) =>
  write(o.slug, () => sql!`
    insert into office_products (slug, price, sizes, in_stock, hidden, affiliate_url, details, is_new, deleted)
    values (${o.slug}, ${o.price}, ${o.sizes}, ${o.in_stock}, ${o.hidden}, ${o.affiliate_url},
            ${o.details ? sql!.json(o.details) : null}, ${o.is_new}, ${o.deleted})
    on conflict (slug) do update set
      price = excluded.price, sizes = excluded.sizes, in_stock = excluded.in_stock, hidden = excluded.hidden,
      affiliate_url = excluded.affiliate_url, details = excluded.details, deleted = excluded.deleted, updated_at = now()`);

export type Bulk = { price: number | null } | { hidden: boolean } | { in_stock: boolean } | { deleted: boolean } | { details: Details };

/** The same change to many products. Everything else about them stays as it is. */
export function saveMany(slugs: string[], change: Bulk) {
  return write(`${slugs.length} products`, () => {
    if ("details" in change)
      return sql!`
        insert into office_products (slug, details) select s, ${sql!.json(change.details)} from unnest(${slugs}::text[]) as s
        on conflict (slug) do update set details = coalesce(office_products.details, '{}'::jsonb) || excluded.details, updated_at = now()`;
    const [column, value] = Object.entries(change)[0];
    return sql!`
      insert into office_products (slug, ${sql!(column)}) select s, ${value} from unnest(${slugs}::text[]) as s
      on conflict (slug) do update set ${sql!(column)} = excluded.${sql!(column)}, updated_at = now()`;
  });
}

export async function saveImage(type: string, bytes: Buffer): Promise<string | null> {
  if (!sql) return null;
  try {
    const [row] = await sql<{ id: string }[]>`insert into office_images (type, bytes) values (${type}, ${bytes}) returning id`;
    return `/img/${row.id}`;
  } catch (e) {
    console.error("office: could not save picture", e);
    return null;
  }
}

export async function getImage(id: string): Promise<{ type: string; bytes: Buffer } | null> {
  if (!sql || !/^[0-9a-f-]{36}$/.test(id)) return null;
  try {
    const [row] = await sql<{ type: string; bytes: Buffer }[]>`select type, bytes from office_images where id = ${id}`;
    return row ?? null;
  } catch (e) {
    console.error("office: could not read picture", e);
    return null;
  }
}

/** null puts the original back. */
export const saveSetting = (key: string, value: unknown) =>
  write(key, () =>
    value === null
      ? sql!`delete from office_settings where key = ${key}`
      : sql!`
        insert into office_settings (key, value) values (${key}, ${sql!.json(value as postgres.JSONValue)})
        on conflict (key) do update set value = excluded.value, updated_at = now()`);

export const countClick = (slug: string) =>
  write(slug, () => sql!`
    insert into office_clicks (slug, clicks) values (${slug}, 1)
    on conflict (slug, day) do update set clicks = office_clicks.clicks + 1`);

export async function getClicks(): Promise<ClickRow[] | null> {
  if (!sql) return null;
  try {
    return [...(await sql<ClickRow[]>`
      select slug, sum(clicks)::int as total,
             coalesce(sum(clicks) filter (where day > current_date - 7), 0)::int as week
      from office_clicks group by slug order by total desc limit 200`)];
  } catch (e) {
    console.error("office: could not read clicks", e);
    return null;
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

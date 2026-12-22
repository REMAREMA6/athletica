import "server-only";
import fs from "node:fs";
import path from "node:path";
import catalogJson from "../../data/catalog.json";

export type Card = {
  i: string; s: string; n: string; b: string; c: string; a: "a" | "k"; g: string;
  k: string; cl: string; m: string; t: string; st: string; pm: string; r: string; sm: string;
  /** Price set in the office. */
  pr?: number;
};
export type Product = {
  i: string; s: string; n: string; b: string; c: string; a: "a" | "k"; g: string; cl: string; m: string;
  gal: string[]; tr: string; st: string; tg: string; in: string; co: string; kb: string[];
  td: Record<string, string>; pm: string; pr: number; sz: string[];
};

export const catalog = catalogJson as Card[];

const ORIGINAL_CATEGORIES = [
  { slug: "boots", label: "Boots", intro: "Firm ground, soft ground, artificial grass — boots from every major brand." },
  { slug: "multi-stud-boots", label: "Multi-Stud", intro: "Multi-stud boots for hard, dry and artificial pitches." },
  { slug: "indoor-shoes", label: "Indoor Shoes", intro: "Futsal and indoor football shoes with flat, grippy soles." },
  { slug: "shin-guards", label: "Shin Guards", intro: "Protection that stays light, from slip-in guards to hard shells." },
  { slug: "balls", label: "Balls", intro: "Match balls, training balls and minis for every level." },
  { slug: "goalkeeper-gloves", label: "Goalkeeper Gloves", intro: "Gloves with grip and protection for keepers at every level." },
  { slug: "socks", label: "Socks", intro: "Match socks, grip socks and training socks." },
  { slug: "jerseys", label: "Jerseys", intro: "Club and national team jerseys, home, away and retro." },
  { slug: "kits", label: "Kits", intro: "Full kits for clubs, nations and teams." },
  { slug: "apparel", label: "Apparel", intro: "Training wear, jackets, hoodies and everyday football style." },
  { slug: "accessories", label: "Accessories", intro: "Bags, laces, caps and everything around the game." },
] as const;

export type Category = { slug: string; label: string; intro: string };
export type CategoryChange = { slug: string; label: string; order: number };
export const CATEGORIES: readonly Category[] = ORIGINAL_CATEGORIES;

// What the store shows: the files plus what the office saved (see store.ts).
let live: Card[] = [];
let liveCategories: readonly Category[] = CATEGORIES;

/** Product fields the office can change. Only the changed ones are saved. */
export type Details = Partial<{ n: string; b: string; c: string; cl: string; g: string; a: "a" | "k"; st: string; in: string; tg: string; gal: string[] }>;
export type Saving = { slug: string; price: number | null; hidden: boolean; deleted: boolean; is_new: boolean; details: Details | null };

const colourKey = (cl: string) => cl.toLowerCase().split(/[^a-z]+/).filter(Boolean)[0] ?? "";

function changed(c: Card, o: Saving): Card {
  const d = o.details ?? {};
  const next = { ...c };
  for (const k of ["n", "b", "c", "cl", "g", "a", "st"] as const) if (d[k] !== undefined) (next as Record<string, unknown>)[k] = d[k];
  if (d.cl !== undefined) next.k = colourKey(d.cl);
  if (d.gal?.[0]) next.m = d.gal[0];
  if (o.price) next.pr = o.price;
  return next;
}

const blankCard = (s: string): Card => ({ i: "", s, n: "", b: "", c: "accessories", a: "a", g: "Unisex", k: "", cl: "", m: "", t: "", st: "", pm: "", r: "", sm: "" });

/** Every product that is not deleted, hidden ones included. New products come first. */
export function allCards(products: Saving[]): Card[] {
  const saved = new Map(products.map((p) => [p.slug, p]));
  if (!saved.size) return catalog;
  const added = products.filter((p) => p.is_new && !p.deleted).map((p) => changed(blankCard(p.slug), p)).reverse();
  return [...added, ...catalog.flatMap((c) => {
    const o = saved.get(c.s);
    return !o ? [c] : o.deleted ? [] : [changed(c, o)];
  })];
}

/** One product's full page data with the office changes. Null when there is no such product or it is deleted. */
export function productFor(slug: string, o?: Saving): Product | null {
  if (o?.deleted) return null;
  const base: Product | null = getProduct(slug) ?? (o?.is_new
    ? { i: "", s: slug, n: "", b: "", c: "accessories", a: "a", g: "Unisex", cl: "", m: "", gal: [], tr: "", st: "", tg: "", in: "", co: "", kb: [], td: {}, pm: "", pr: 0, sz: [] }
    : null);
  if (!base) return null;
  const p = { ...base, ...o?.details };
  return { ...p, m: p.gal[0] ?? p.m };
}

export function applyOffice(products: Saving[], changes?: CategoryChange[]) {
  const hidden = new Set(products.filter((p) => p.hidden).map((p) => p.slug));
  const all = allCards(products);
  live = hidden.size ? all.filter((c) => !hidden.has(c.s)) : all;
  const by = new Map((changes ?? []).map((c) => [c.slug, c]));
  liveCategories = CATEGORIES.map((c, i) => ({ ...c, label: by.get(c.slug)?.label || c.label, order: by.get(c.slug)?.order ?? i + 1 }))
    .sort((a, b) => a.order - b.order);
}

export const categories = () => liveCategories;
export const liveCards = () => live;
export const catLabel = (slug: string) => liveCategories.find((c) => c.slug === slug)?.label ?? "Shop";

export { img } from "./img";

export const brandSlug = (b: string) => b.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export function brands(): [string, number][] {
  const m = new Map<string, number>();
  for (const c of live) m.set(c.b, (m.get(c.b) ?? 0) + 1);
  return [...m.entries()].filter(([b]) => b).sort((a, b) => b[1] - a[1]);
}
export const brandFromSlug = (s: string) => brands().find(([b]) => brandSlug(b) === s)?.[0];

export type Filters = {
  cat?: string; brand?: string; model?: string; sub?: string; aud?: string; gender?: string; color?: string; traction?: string;
  q?: string; sort?: string; page?: number;
};
export const PAGE_SIZE = 24;

function matches(c: Card, f: Filters, skip?: keyof Filters) {
  if (skip !== "cat" && f.cat && c.c !== f.cat) return false;
  if (skip !== "brand" && f.brand && c.b !== f.brand) return false;
  if (skip !== "model" && f.model && c.r !== f.model) return false;
  if (skip !== "sub" && f.sub && c.sm !== f.sub) return false;
  if (skip !== "aud" && f.aud && c.a !== f.aud) return false;
  if (skip !== "gender" && f.gender && c.g !== f.gender) return false;
  if (skip !== "color" && f.color && c.k !== f.color) return false;
  if (skip !== "traction" && f.traction && c.t !== f.traction) return false;
  if (f.q) {
    const hay = `${c.n} ${c.b} ${c.st} ${c.cl}`.toLowerCase();
    for (const t of f.q.toLowerCase().split(/\s+/).filter(Boolean)) if (!hay.includes(t)) return false;
  }
  return true;
}

function facet(from: Card[], f: Filters, key: keyof Filters, pick: (c: Card) => string) {
  const m = new Map<string, number>();
  for (const c of from) if (matches(c, f, key)) { const v = pick(c); if (v) m.set(v, (m.get(v) ?? 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

/** from: the office searches the whole catalog, hidden products included. */
export function query(f: Filters, from: Card[] = live, size = PAGE_SIZE) {
  let list = from.filter((c) => matches(c, f));
  if (f.sort === "az") list = [...list].sort((a, b) => a.n.localeCompare(b.n));
  if (f.sort === "za") list = [...list].sort((a, b) => b.n.localeCompare(a.n));
  const total = list.length;
  const page = Math.max(1, f.page ?? 1);
  return {
    total, page, pages: Math.max(1, Math.ceil(total / size)),
    items: list.slice((page - 1) * size, page * size),
    facets: {
      brand: facet(from, f, "brand", (c) => c.b).slice(0, 40),
      model: facet(from, f, "model", (c) => c.r).slice(0, 60),
      sub: f.model ? facet(from, f, "sub", (c) => c.sm).slice(0, 60) : [],
      color: facet(from, f, "color", (c) => c.k),
    },
  };
}

export const brandsInCat = (cat: string) => {
  const m = new Map<string, number>();
  for (const c of live) if (c.c === cat && c.b) m.set(c.b, (m.get(c.b) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
export const brandInCatFromSlug = (cat: string, s: string) => brandsInCat(cat).find(([b]) => brandSlug(b) === s)?.[0];

export function pick(f: Filters, n = 12, offset = 0) {
  return live.filter((c) => matches(c, f)).slice(offset, offset + n);
}
export function find(re: RegExp, f: Filters = {}) {
  return live.find((c) => re.test(c.n) && matches(c, f));
}

export function getProduct(slug: string): Product | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "items", `${slug}.json`), "utf8"));
  } catch {
    return null;
  }
}

export function options(pm: string, slug: string, n = 10) {
  if (!pm) return [];
  return live.filter((c) => c.pm === pm && c.s !== slug).slice(0, n);
}

export function pickRe(f: Filters, re: RegExp, n = 12, offset = 0) {
  return live.filter((c) => matches(c, f) && re.test(c.n)).slice(offset, offset + n);
}

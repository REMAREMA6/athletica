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

export function applyOffice(products: { slug: string; price: number | null; hidden: boolean }[], changes?: CategoryChange[]) {
  const saved = new Map(products.map((p) => [p.slug, p]));
  live = saved.size
    ? catalog.filter((c) => !saved.get(c.s)?.hidden).map((c) => {
        const price = saved.get(c.s)?.price;
        return price ? { ...c, pr: price } : c;
      })
    : catalog;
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
export function query(f: Filters, from: Card[] = live) {
  let list = from.filter((c) => matches(c, f));
  if (f.sort === "az") list = [...list].sort((a, b) => a.n.localeCompare(b.n));
  if (f.sort === "za") list = [...list].sort((a, b) => b.n.localeCompare(a.n));
  const total = list.length;
  const page = Math.max(1, f.page ?? 1);
  return {
    total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    items: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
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

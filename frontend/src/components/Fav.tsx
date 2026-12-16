"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { HeartIcon } from "./Icons";

const KEY = "athletica:favs";
const listeners = new Set<() => void>();
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
let cache = "[]";
function snapshot() { const v = localStorage.getItem(KEY) || "[]"; if (v !== cache) cache = v; return cache; }
function subscribe(cb: () => void) { listeners.add(cb); window.addEventListener("storage", cb); return () => { listeners.delete(cb); window.removeEventListener("storage", cb); }; }
export function useFavs(): string[] {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  try { return JSON.parse(raw); } catch { return []; }
}
export function toggleFav(slug: string) {
  const cur = read();
  const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [slug, ...cur];
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function FavButton({ slug, className = "", label = false }: { slug: string; className?: string; label?: boolean }) {
  const favs = useFavs();
  const on = favs.includes(slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Remove from favourites" : "Add to favourites"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFav(slug); }}
      className={`focus-ring inline-flex items-center gap-2 transition ${on ? "text-lime" : "text-neutral-500 hover:text-white"} ${className}`}
    >
      <HeartIcon filled={on} />
      {label && <span className="text-sm font-semibold">{on ? "Saved to favourites" : "Add to favourites"}</span>}
    </button>
  );
}

export function FavCount() {
  const favs = useFavs();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || favs.length === 0) return null;
  return <span className="absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-lime px-1 text-[10px] font-bold text-black">{favs.length}</span>;
}

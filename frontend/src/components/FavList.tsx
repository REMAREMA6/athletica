"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useFavs } from "./Fav";
import { img } from "@/lib/img";
import { FavButton } from "./Fav";

type C = { s: string; n: string; b: string; m: string; st: string; pr?: number };
export function FavList() {
  const favs = useFavs();
  const [items, setItems] = useState<C[] | null>(null);
  useEffect(() => {
    if (!favs.length) { setItems([]); return; }
    fetch(`/api/cards?slugs=${encodeURIComponent(favs.join(","))}`).then((r) => r.json()).then(setItems).catch(() => setItems([]));
  }, [favs.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  if (items === null) return <p className="mt-10 text-muted">Loading…</p>;
  if (!favs.length || !items.length) return (
    <div className="mt-10 rounded-3xl border border-dashed border-line p-16 text-center">
      <p className="font-display text-3xl font-bold uppercase">Nothing saved yet</p>
      <p className="mt-2 text-sm text-muted">Tap the heart on any product to keep it here.</p>
      <Link href="/c/boots" className="mt-6 inline-block rounded-full bg-lime px-6 py-2.5 text-sm font-bold text-black">Browse boots</Link>
    </div>
  );
  return (
    <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 xl:grid-cols-5">
      {items.filter((i) => favs.includes(i.s)).map((p) => (
        <article key={p.s} className="group relative">
          <Link href={`/p/${p.s}`} className="block aspect-square overflow-hidden rounded-2xl bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img(p.m, 520)} alt={p.n} loading="lazy" className="h-full w-full object-contain p-4 transition duration-500 group-hover:scale-105" />
          </Link>
          <FavButton slug={p.s} className="absolute right-2 top-2 rounded-full bg-black/70 p-2" />
          <Link href={`/p/${p.s}`} className="mt-3 block"><p className="text-[11px] font-bold uppercase tracking-wider text-lime">{p.b}</p><h3 className="mt-1 line-clamp-2 text-sm font-semibold">{p.n}</h3>{p.pr ? <p className="mt-1 text-sm font-extrabold">€{p.pr.toFixed(2)}</p> : null}</Link>
        </article>
      ))}
    </div>
  );
}

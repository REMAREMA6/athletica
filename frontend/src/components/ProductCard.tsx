import Link from "next/link";
import type { Card } from "@/lib/data";
import { img } from "@/lib/data";
import { FavButton } from "./Fav";

export function ProductCard({ p, priority = false, compact = false }: { p: Card; priority?: boolean; compact?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      <Link href={`/p/${p.s}`} className="focus-ring relative block aspect-square overflow-hidden rounded-2xl bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img(p.m, 520)} alt={p.n} loading={priority ? "eager" : "lazy"} width={520} height={520}
          className="h-full w-full object-contain p-4 transition duration-500 group-hover:scale-[1.06]" />
        <span className="absolute left-3 top-3 rounded-full bg-black/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-lime">{p.b}</span>
      </Link>
      <FavButton slug={p.s} className="absolute right-2 top-2 rounded-full bg-black/70 p-2 backdrop-blur" />
      <Link href={`/p/${p.s}`} className="mt-2 block">
        <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug text-white transition group-hover:text-lime">{p.n}</h3>
        {!compact && p.st && <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-muted">{p.st}</p>}
        {p.pr ? <p className="mt-1 text-[15px] font-extrabold text-white">€{p.pr.toFixed(2)}</p> : null}
        {p.cl && <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{p.cl}</p>}
      </Link>
    </article>
  );
}

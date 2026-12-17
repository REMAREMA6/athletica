"use client";
import Link from "next/link";
import { useRef } from "react";
import type { Tile } from "@/lib/banners";
import { useDragScroll } from "./useDragScroll";
import { RowArrows } from "./RowArrows";

/**
 * Banner shapes measured on Football Mania (desktop 1920 and 1425):
 *  strip : 3 shown, picture ratio 471:193 (2.44), caption bar 41px under it
 *  tall  : 3 shown, picture ratio 471:565, caption bar under it (also used for the rounded "card" row)
 *  half  : 2 tiles side by side, title line above, picture ratio 706:289, stacked on phone
 * Pictures sit 5px inside their tile, so the gap between two pictures is 20px, like Football Mania.
 */
export type Shape = "strip" | "tall" | "card" | "half";
const IMG: Record<Shape, string> = {
  strip: "aspect-[471/193]",
  tall: "aspect-[471/565]",
  card: "aspect-[471/565]",
  half: "aspect-[706/289]",
};

function Cell({ t, shape }: { t: Tile; shape: Shape }) {
  const round = shape === "card" ? "rounded-3xl" : "";
  const half = shape === "half";
  return (
    <Link href={t.href} draggable={false} className={`group focus-ring block ${half ? "pb-2.5 pl-2.5 pr-[15px]" : "px-[5px]"}`}>
      {half && <p className="flex h-9 items-center text-base font-bold text-white group-hover:text-lime">{t.title}</p>}
      <div className={`relative w-full overflow-hidden bg-panel ${round} ${IMG[shape]}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.photo} alt="" draggable={false} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        {half && <span className="absolute bottom-4 left-4 inline-flex rounded-full bg-lime px-5 py-2 text-xs font-extrabold uppercase text-black">Shop</span>}
      </div>
      {!half && <p className="flex h-[41px] items-center justify-center px-1 text-center text-sm font-semibold text-white/90 group-hover:text-lime">{t.title}</p>}
    </Link>
  );
}

export function BannerRow({ tiles, shape = "strip" }: { tiles: Tile[]; shape?: Shape }) {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  if (shape === "half") {
    return (
      <section className="home-col mt-2.5" aria-label="Featured" data-banner>
        <div className="grid md:grid-cols-2">{tiles.map((t) => <Cell key={t.title} t={t} shape={shape} />)}</div>
      </section>
    );
  }
  return (
    <section className="home-col mt-2.5" aria-label="Featured" data-banner>
      <div className="relative">
        <RowArrows target={ref} />
        <div ref={ref} data-swipe-row className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto">
          {tiles.map((t) => (
            <div key={t.title} className="w-[78vw] shrink-0 snap-start sm:w-[calc((100%-0.625rem)/2)] lg:w-[calc((100%-1.25rem)/3)]">
              <Cell t={t} shape={shape} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

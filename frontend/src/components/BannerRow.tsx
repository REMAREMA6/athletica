"use client";
import Link from "next/link";
import { useRef } from "react";
import type { Tile } from "@/lib/banners";
import { useDragScroll } from "./useDragScroll";
import { RowArrows } from "./RowArrows";

/**
 * Banner row shapes, measured from the Football Mania home page (desktop, 1425px wide):
 *  strip : 3 shown, each 464 x 190  (+ caption bar)   -> aspect 464/190
 *  tall  : 3 shown, each 464 x ~556 (+ caption bar)   -> aspect 464/556
 *  card  : 3 shown, each 464 x ~540, rounded corners  -> aspect 464/540
 *  half  : 2 tiles, each half the page width ~685 x 285 -> aspect 685/285 (stacked on phone)
 */
export type Shape = "strip" | "tall" | "card" | "half";
const ASPECT: Record<Shape, string> = { strip: "464 / 190", tall: "464 / 556", card: "464 / 540", half: "685 / 285" };

function Cell({ t, shape }: { t: Tile; shape: Shape }) {
  const round = shape === "card" ? "rounded-3xl" : "";
  return (
    <Link href={t.href} draggable={false} className="group focus-ring block">
      <div className={`overflow-hidden bg-panel ${round}`} style={{ aspectRatio: ASPECT[shape] }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.photo} alt="" draggable={false} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      </div>
      <p className="px-1 py-3 text-center text-sm font-semibold text-white/90 group-hover:text-lime">{t.title}</p>
    </Link>
  );
}

export function BannerRow({ tiles, shape = "strip" }: { tiles: Tile[]; shape?: Shape }) {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  if (shape === "half") {
    return (
      <section className="mt-10 px-3.5" aria-label="Featured" data-banner>
        <div className="grid gap-2.5 md:grid-cols-2">{tiles.map((t) => <Cell key={t.title} t={t} shape={shape} />)}</div>
      </section>
    );
  }
  return (
    <section className="mt-10 px-3.5" aria-label="Featured" data-banner>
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

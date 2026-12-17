"use client";
import Link from "next/link";
import { useRef } from "react";
import type { Tile } from "@/lib/banners";
import { useDragScroll } from "./useDragScroll";
import { RowArrows } from "./RowArrows";

/**
 * Banner shapes measured on Football Mania (desktop 1920 and 1425):
 *  strip : 3 shown, picture 193px tall, caption bar 41px under it
 *  tall  : 3 shown, picture 565px tall, caption bar under it (also used for the rounded "card" row)
 *  half  : 2 tiles side by side, 335px tall, text and button on top of the picture, stacked on phone
 */
export type Shape = "strip" | "tall" | "card" | "half";
const IMG: Record<Shape, string> = {
  strip: "aspect-[471/193] lg:aspect-auto lg:h-[193px]",
  tall: "aspect-[471/565] lg:aspect-auto lg:h-[565px]",
  card: "aspect-[471/565] lg:aspect-auto lg:h-[565px]",
  half: "aspect-[731/335] lg:aspect-auto lg:h-[335px]",
};

function Cell({ t, shape }: { t: Tile; shape: Shape }) {
  const round = shape === "card" ? "rounded-3xl" : "";
  const half = shape === "half";
  return (
    <Link href={t.href} draggable={false} className="group focus-ring relative block">
      <div className={`w-full overflow-hidden bg-panel ${round} ${IMG[shape]}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.photo} alt="" draggable={false} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      </div>
      {half ? (
        <>
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/20 to-transparent" />
          <div className="absolute left-6 top-6">
            <p className="font-display text-3xl font-extrabold uppercase leading-none text-white">{t.title}</p>
            <span className="mt-4 inline-flex rounded-full bg-lime px-5 py-2 text-xs font-extrabold uppercase text-black">Shop</span>
          </div>
        </>
      ) : (
        <p className="flex h-[41px] items-center justify-center px-1 text-center text-sm font-semibold text-white/90 group-hover:text-lime">{t.title}</p>
      )}
    </Link>
  );
}

export function BannerRow({ tiles, shape = "strip" }: { tiles: Tile[]; shape?: Shape }) {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  if (shape === "half") {
    return (
      <section className="home-col mt-2.5" aria-label="Featured" data-banner>
        <div className="grid gap-2.5 md:grid-cols-2">{tiles.map((t) => <Cell key={t.title} t={t} shape={shape} />)}</div>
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

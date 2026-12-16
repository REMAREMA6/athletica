"use client";
import Link from "next/link";
import { useRef } from "react";
import type { Tile } from "@/lib/banners";
import { ArrowRight, ChevronLeft, ChevronRight } from "./Icons";

export function BannerRow({ tiles, big = false }: { tiles: Tile[]; big?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const w = big ? "w-[85vw] md:w-[calc((100%-1rem)/2)]" : "w-[78vw] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]";
  const arrow = "focus-ring absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur transition hover:border-lime hover:text-lime md:grid";
  return (
    <section className="container-x group/b relative mt-10" aria-label="Featured categories">
      <div ref={ref} className="no-scrollbar flex snap-x gap-4 overflow-x-auto">
        {tiles.map((t) => (
          <Link key={t.title} href={t.href} className={`group focus-ring relative shrink-0 snap-start overflow-hidden rounded-3xl border border-line bg-panel ${w}`}>
            <div className={`${big ? "aspect-[16/8]" : "aspect-[16/10]"} overflow-hidden`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.photo} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
              <span className="font-display text-2xl font-extrabold uppercase leading-none text-white md:text-3xl">{t.title}</span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime text-black transition group-hover:translate-x-1"><ArrowRight /></span>
            </div>
          </Link>
        ))}
      </div>
      {tiles.length > (big ? 2 : 3) && (
        <>
          <button aria-label="Scroll left" onClick={() => go(-1)} className={`${arrow} left-6`}><ChevronLeft /></button>
          <button aria-label="Scroll right" onClick={() => go(1)} className={`${arrow} right-6`}><ChevronRight /></button>
        </>
      )}
    </section>
  );
}

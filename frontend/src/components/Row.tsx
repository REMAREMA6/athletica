"use client";
import Link from "next/link";
import { useRef } from "react";
import { useDragScroll } from "./useDragScroll";
import { RowArrows } from "./RowArrows";

/** Product row: same column as Football Mania (max 1500px, 1% side padding), 10px between rows. */
export function Row({ title, more, children }: { title: string; more?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  return (
    <section className="home-col mt-2.5">
      <div className="flex h-[29px] items-baseline gap-3">
        <h2 className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide">{title}</h2>
        {more && <Link href={more} className="text-xs font-semibold text-lime hover:underline">See all</Link>}
      </div>
      <div className="relative">
        <RowArrows target={ref} />
        <div ref={ref} data-swipe-row className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto">
          {children}
        </div>
      </div>
    </section>
  );
}

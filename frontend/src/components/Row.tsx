"use client";
import Link from "next/link";
import { useRef } from "react";
import { ArrowRight } from "./Icons";
import { useDragScroll } from "./useDragScroll";
import { RowArrows } from "./RowArrows";

export function Row({ title, more, children }: { title: string; more?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  return (
    <section className="container-x mt-14">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide md:text-4xl">{title}</h2>
        {more && <Link href={more} className="group flex items-center gap-1.5 text-sm font-semibold text-lime">See all <span className="transition group-hover:translate-x-1"><ArrowRight /></span></Link>}
      </div>
      <div className="relative">
      <RowArrows target={ref} />
      <div ref={ref} data-swipe-row className="no-scrollbar -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
        {children}
      </div>
      </div>
    </section>
  );
}

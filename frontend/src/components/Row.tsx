"use client";
import Link from "next/link";
import { useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "./Icons";

export function Row({ title, more, children }: { title: string; more?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const btn = "focus-ring grid h-9 w-9 place-items-center rounded-full border border-line bg-panel text-white transition hover:border-lime hover:text-lime";
  return (
    <section className="container-x mt-14">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide md:text-4xl">{title}</h2>
        <div className="flex items-center gap-3">
          {more && <Link href={more} className="group hidden items-center gap-1.5 text-sm font-semibold text-lime sm:flex">See all <span className="transition group-hover:translate-x-1"><ArrowRight /></span></Link>}
          <button aria-label="Scroll left" onClick={() => go(-1)} className={`${btn} !hidden lg:!grid`}><ChevronLeft /></button>
          <button aria-label="Scroll right" onClick={() => go(1)} className={`${btn} !hidden lg:!grid`}><ChevronRight /></button>
        </div>
      </div>
      <div ref={ref} className="no-scrollbar -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
        {children}
      </div>
    </section>
  );
}

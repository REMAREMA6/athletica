"use client";
import type { RefObject } from "react";
import { ChevronLeft, ChevronRight } from "./Icons";

/** Desktop-only (lg and up) scroll buttons for a horizontal row. Hidden on tablet and phone. */
export function RowArrows({ target }: { target: RefObject<HTMLElement | null> }) {
  const by = (d: number) => { const el = target.current; if (el) el.scrollBy({ left: d * el.clientWidth * 0.85, behavior: "smooth" }); };
  const cls = "focus-ring absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/70 text-white backdrop-blur transition hover:border-lime hover:text-lime lg:grid";
  return (
    <>
      <button aria-label="Scroll left" onClick={() => by(-1)} className={`${cls} -left-5`}><ChevronLeft /></button>
      <button aria-label="Scroll right" onClick={() => by(1)} className={`${cls} -right-5`}><ChevronRight /></button>
    </>
  );
}

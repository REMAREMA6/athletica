"use client";
import { useRef, useState } from "react";
import { img } from "@/lib/img";

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const more = images.length > 6;
  // One step = one thumbnail (56px) plus the gap (8px).
  const step = (d: number) => strip.current?.scrollBy({ top: d * 64, behavior: "smooth" });
  const arrow = "focus-ring hidden h-6 w-14 place-items-center text-neutral-400 hover:text-lime md:grid";
  return (
    <div className="grid gap-3 md:grid-cols-[56px_minmax(0,1fr)]">
      <div className="order-2 flex min-w-0 flex-col items-center gap-1 md:order-1 md:justify-center">
        {more && <button type="button" onClick={() => step(-1)} aria-label="Previous images" className={arrow}>▲</button>}
        <div ref={strip} className="no-scrollbar flex w-full gap-2 overflow-x-auto py-0.5 md:max-h-[380px] md:flex-col md:items-center md:overflow-y-auto">
          {images.map((s, n) => (
            <button key={s} onClick={() => setI(n)} aria-label={`Image ${n + 1}`}
              className={`focus-ring h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white transition md:h-14 md:w-14 ${n === i ? "ring-2 ring-inset ring-lime" : "opacity-70 hover:opacity-100"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(s, 160)} alt="" loading="lazy" className="h-full w-full object-contain p-1" />
            </button>
          ))}
        </div>
        {more && <button type="button" onClick={() => step(1)} aria-label="More images" className={arrow}>▼</button>}
      </div>
      <div className="order-1 overflow-hidden rounded-3xl bg-white md:order-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img(images[i], 1100)} alt={alt} className="aspect-square w-full object-contain p-6 lg:aspect-auto lg:h-[500px]" />
      </div>
    </div>
  );
}

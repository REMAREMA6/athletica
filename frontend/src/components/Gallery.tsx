"use client";
import { useState } from "react";
import { img } from "@/lib/img";

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  return (
    <div className="grid gap-4 md:grid-cols-[84px_1fr]">
      <div className="no-scrollbar order-2 flex gap-3 overflow-x-auto md:order-1 md:max-h-[640px] md:flex-col md:overflow-y-auto">
        {images.map((s, n) => (
          <button key={s} onClick={() => setI(n)} aria-label={`Image ${n + 1}`}
            className={`focus-ring h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white transition md:h-[84px] md:w-[84px] ${n === i ? "ring-2 ring-lime" : "opacity-70 hover:opacity-100"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img(s, 160)} alt="" loading="lazy" className="h-full w-full object-contain p-1.5" />
          </button>
        ))}
      </div>
      <div className="order-1 overflow-hidden rounded-3xl bg-white md:order-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img(images[i], 1100)} alt={alt} className="aspect-square w-full object-contain p-6 md:p-10" />
      </div>
    </div>
  );
}

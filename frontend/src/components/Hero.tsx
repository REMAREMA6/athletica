"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "./Icons";

export type Slide = { kicker: string; title: string; text: string; cta: string; href: string; image: string };

export function Hero({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (hover) return;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [hover, slides.length]);
  const circle = "focus-ring grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur transition hover:border-lime hover:text-lime";
  return (
    <section className="container-x pt-5" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} aria-roledescription="carousel">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-panel">
        <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
          {slides.map((s, n) => (
            <div key={n} className="relative grid min-h-[420px] w-full shrink-0 items-center overflow-hidden md:min-h-[520px] md:grid-cols-2" aria-hidden={n !== i}>
              <div className="pointer-events-none absolute -bottom-24 -right-24 h-[340px] w-[340px] rounded-full bg-lime md:bottom-auto md:right-[-40px] md:top-1/2 md:h-[600px] md:w-[600px] md:-translate-y-1/2" />
              <div className="relative z-10 p-7 md:p-14">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime">{s.kicker}</p>
                <h1 className="font-display mt-3 whitespace-pre-line text-5xl font-extrabold uppercase leading-[0.92] text-white md:text-7xl">{s.title}</h1>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-300 md:text-base">{s.text}</p>
                <Link href={s.href} tabIndex={n === i ? 0 : -1} className="focus-ring mt-7 inline-flex rounded-full bg-lime px-7 py-3 text-sm font-extrabold uppercase tracking-wide text-black transition hover:bg-white">{s.cta}</Link>
              </div>
              <div className="relative z-10 flex items-center justify-center px-6 pb-16 md:p-10">
                <div className="w-full max-w-[460px] -rotate-2 overflow-hidden rounded-[28px] bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,.6)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image} alt="" className="aspect-[4/3] w-full object-contain p-6" loading={n === 0 ? "eager" : "lazy"} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute bottom-5 right-5 z-20 flex gap-2">
          <button aria-label="Previous slide" className={circle} onClick={() => setI((i - 1 + slides.length) % slides.length)}><ChevronLeft /></button>
          <button aria-label="Next slide" className={circle} onClick={() => setI((i + 1) % slides.length)}><ChevronRight /></button>
        </div>
        <div className="absolute bottom-6 left-7 z-20 flex gap-2 md:left-14">
          {slides.map((_, n) => (
            <button key={n} aria-label={`Go to slide ${n + 1}`} onClick={() => setI(n)} className={`h-1.5 rounded-full transition-all ${n === i ? "w-8 bg-lime" : "w-3 bg-white/30 hover:bg-white/60"}`} />
          ))}
        </div>
      </div>
    </section>
  );
}

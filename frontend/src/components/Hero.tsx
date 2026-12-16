"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "./Icons";

export type Slide = { title: string; text: string; cta: string; href: string; photo: string };

export function Hero({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [dx, setDx] = useState(0);
  const [drag, setDrag] = useState(false);
  const start = useRef<{ x: number; y: number; lock: boolean | null }>({ x: 0, y: 0, lock: null });
  const go = (d: number) => setI((x) => (x + d + slides.length) % slides.length);
  const onStart = (e: React.TouchEvent) => { const t = e.touches[0]; start.current = { x: t.clientX, y: t.clientY, lock: null }; setDrag(true); setHover(true); };
  const onMove = (e: React.TouchEvent) => {
    const t = e.touches[0]; const mx = t.clientX - start.current.x; const my = t.clientY - start.current.y;
    if (start.current.lock === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) start.current.lock = Math.abs(mx) > Math.abs(my);
    if (start.current.lock) setDx(mx);
  };
  const onEnd = () => {
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    setDx(0); setDrag(false); setHover(false);
  };
  useEffect(() => {
    if (hover) return;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, [hover, slides.length]);
  const circle = "focus-ring grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur transition hover:border-lime hover:text-lime";
  return (
    <section onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} aria-roledescription="carousel" aria-label="Featured">
      <div className="relative overflow-hidden" style={{ touchAction: "pan-y" }} onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onEnd}>
        <div className={`flex ${drag ? "" : "transition-transform duration-700 ease-out"}`} style={{ transform: `translateX(calc(-${i * 100}% + ${dx}px))` }}>
          {slides.map((s, n) => (
            <div key={n} className="w-full shrink-0" aria-hidden={n !== i}>
              <div className="relative h-[58vh] min-h-[360px] md:h-[560px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.photo} alt="" loading={n === 0 ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 hidden bg-gradient-to-r from-black/85 via-black/40 to-transparent md:block" />
                <div className="container-x relative hidden h-full items-center md:flex">
                  <div className="max-w-lg">
                    <h1 className="font-display text-7xl font-extrabold uppercase leading-[0.92] text-white">{s.title}</h1>
                    <p className="mt-4 max-w-md text-base leading-relaxed text-neutral-200">{s.text}</p>
                    <Link href={s.href} tabIndex={n === i ? 0 : -1} className="focus-ring mt-7 inline-flex rounded-full bg-lime px-8 py-3.5 text-sm font-extrabold uppercase tracking-wide text-black transition hover:bg-white">{s.cta}</Link>
                  </div>
                </div>
              </div>
              <div className="bg-ink px-5 pb-12 pt-6 text-center md:hidden">
                <h1 className="font-display text-4xl font-extrabold uppercase leading-none text-white">{s.title}</h1>
                <p className="mx-auto mt-3 max-w-sm text-sm text-neutral-300">{s.text}</p>
                <Link href={s.href} tabIndex={n === i ? 0 : -1} className="focus-ring mt-5 inline-flex rounded-full bg-lime px-7 py-3 text-sm font-extrabold uppercase tracking-wide text-black">{s.cta}</Link>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute bottom-6 right-8 z-20 hidden gap-2 lg:flex">
          <button aria-label="Previous slide" className={circle} onClick={() => setI((i - 1 + slides.length) % slides.length)}><ChevronLeft /></button>
          <button aria-label="Next slide" className={circle} onClick={() => setI((i + 1) % slides.length)}><ChevronRight /></button>
        </div>
        <div className="absolute left-1/2 top-[calc(58vh-1.5rem)] z-20 flex -translate-x-1/2 gap-2 md:bottom-7 md:left-[max(2rem,calc((100%-1360px)/2+2rem))] md:top-auto md:translate-x-0">
          {slides.map((_, n) => (
            <button key={n} aria-label={`Go to slide ${n + 1}`} onClick={() => setI(n)} className={`h-1.5 rounded-full transition-all ${n === i ? "w-8 bg-lime" : "w-3 bg-white/40 hover:bg-white/70"}`} />
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "./Icons";

export type Slide = { title: string; text: string; cta: string; href: string; photo: string };

/**
 * Same structure as Football Mania's hero (desktop): the current slide sits in the 1500px column
 * (1462px at 1920), the neighbours peek in on both sides, the loop never ends, the dots sit under
 * the picture and the arrows sit at the far edges of the screen. On phones: one full-width slide.
 */
export function Hero({ slides }: { slides: Slide[] }) {
  const n = slides.length;
  const ext = [slides[n - 1], ...slides, slides[0]];
  const box = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(0);
  const [pos, setPos] = useState(1);
  const [anim, setAnim] = useState(true);
  const [hover, setHover] = useState(false);
  const [dx, setDx] = useState(0);
  const [drag, setDrag] = useState(false);
  const st = useRef({ x: 0, y: 0, lock: null as boolean | null, moved: false, down: false });

  useEffect(() => {
    const el = box.current; if (!el) return;
    const read = () => setCw(el.clientWidth);
    read();
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const wide = cw >= 768;
  // Football Mania: the neighbours only peek in when the screen is wider than the 1500px column
  const cols = Math.min(1500, cw);
  const peek = wide && cw > cols;
  const W = !cw ? 0 : peek ? cols - 40 : cw;
  const G = peek ? 10 : 0;
  const x = cw ? (cw - W) / 2 - pos * (W + G) + dx : 0;
  const active = (((pos - 1) % n) + n) % n;

  const go = (d: number) => setPos((p) => Math.max(0, Math.min(n + 1, p + d)));
  const onEnd = () => {
    if (pos === 0 || pos === n + 1) {
      setAnim(false); setPos(pos === 0 ? n : 1);
      requestAnimationFrame(() => requestAnimationFrame(() => setAnim(true)));
    }
  };
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    st.current = { x: e.clientX, y: e.clientY, lock: null, moved: false, down: true };
    setHover(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = st.current; if (!s.down) return;
    const mx = e.clientX - s.x, my = e.clientY - s.y;
    if (s.lock === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) s.lock = Math.abs(mx) > Math.abs(my);
    if (s.lock) { s.moved = true; setDrag(true); setDx(mx); }
  };
  const onUp = () => {
    const s = st.current; if (!s.down) return;
    s.down = false;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    setDx(0); setDrag(false); setHover(false);
  };
  const onClickCapture = (e: React.MouseEvent) => { if (st.current.moved) { e.preventDefault(); e.stopPropagation(); st.current.moved = false; } };
  useEffect(() => {
    if (hover || !cw) return;
    const t = setInterval(() => go(1), 6500);
    return () => clearInterval(t);
  }, [hover, cw, n]);

  const slide = (s: Slide, k: number, live: boolean) => (
    <div key={k} className="shrink-0" style={{ width: W || "100%" }} aria-hidden={!live}>
      <div className="relative aspect-auto h-[58vh] min-h-[360px] md:aspect-[1460/598] md:h-auto md:min-h-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.photo} alt="" draggable={false} loading={k === 1 ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-black/70 via-black/20 to-transparent md:block" />
        <div className="absolute left-8 top-8 hidden max-w-xl md:block">
          <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.95] text-white lg:text-6xl">{s.title}</h1>
          <p className="mt-3 max-w-md text-base leading-relaxed text-neutral-100">{s.text}</p>
          <Link href={s.href} tabIndex={live ? 0 : -1} className="focus-ring mt-5 inline-flex rounded-full bg-lime px-8 py-3 text-sm font-extrabold uppercase tracking-wide text-black transition hover:bg-white">{s.cta}</Link>
        </div>
      </div>
      <div className="bg-ink px-5 pb-12 pt-6 text-center md:hidden">
        <h1 className="font-display text-4xl font-extrabold uppercase leading-none text-white">{s.title}</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-neutral-300">{s.text}</p>
        <Link href={s.href} tabIndex={live ? 0 : -1} className="focus-ring mt-5 inline-flex rounded-full bg-lime px-7 py-3 text-sm font-extrabold uppercase tracking-wide text-black">{s.cta}</Link>
      </div>
    </div>
  );

  return (
    <section ref={box} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} aria-roledescription="carousel" aria-label="Featured">
      <div data-hero className={`relative select-none overflow-hidden ${drag ? "cursor-grabbing" : "cursor-grab"}`} style={{ touchAction: "pan-y" }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} onPointerCancel={onUp} onClickCapture={onClickCapture} onDragStart={(e) => e.preventDefault()}>
        {cw ? (
          <div className={`flex ${drag || !anim ? "" : "transition-transform duration-700 ease-out"}`} style={{ gap: G, transform: `translateX(${x}px)` }} onTransitionEnd={onEnd}>
            {ext.map((s, k) => slide(s, k, k - 1 === active || (k === 0 && active === n - 1 && false)))}
          </div>
        ) : (
          slide(slides[0], 1, true)
        )}
        <div className="pointer-events-none absolute inset-x-0 top-[calc(50%-1.375rem)] z-20 hidden justify-between px-3 lg:flex">
          <button aria-label="Previous slide" onPointerDown={(e) => e.stopPropagation()} onClick={() => go(-1)} className="pointer-events-auto focus-ring grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur transition hover:border-lime hover:text-lime"><ChevronLeft /></button>
          <button aria-label="Next slide" onPointerDown={(e) => e.stopPropagation()} onClick={() => go(1)} className="pointer-events-auto focus-ring grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur transition hover:border-lime hover:text-lime"><ChevronRight /></button>
        </div>
        <div className="absolute left-1/2 top-[calc(58vh-1.5rem)] z-20 flex -translate-x-1/2 gap-2 md:hidden">
          {slides.map((_, k) => (
            <button key={k} aria-label={`Go to slide ${k + 1}`} onClick={() => setPos(k + 1)} className={`h-1.5 rounded-full transition-all ${k === active ? "w-8 bg-lime" : "w-3 bg-white/40"}`} />
          ))}
        </div>
      </div>
      <div className="hidden h-[15px] items-center justify-center gap-2 md:flex">
        {slides.map((_, k) => (
          <button key={k} aria-label={`Go to slide ${k + 1}`} onClick={() => setPos(k + 1)} className={`h-1.5 rounded-full transition-all ${k === active ? "w-8 bg-lime" : "w-3 bg-white/30 hover:bg-white/60"}`} />
        ))}
      </div>
    </section>
  );
}

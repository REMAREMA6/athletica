import Link from "next/link";
import { Suspense } from "react";
import { BagIcon, HeartIcon, UserIcon } from "./Icons";
import { FavCount } from "./Fav";
import { SearchBox } from "./SearchBox";
import { Nav, AudienceTabs } from "./Nav";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="Athletica home" className={`font-display text-[30px] font-extrabold uppercase leading-none tracking-tight ${className}`}>
      <span className="text-white">Athlet</span><span className="text-lime">ica</span>
    </Link>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink/90 backdrop-blur-xl">
      <div className="container-x flex items-center gap-4 py-3 md:gap-8">
        <div className="flex items-center gap-5">
          <Logo />
          <Suspense fallback={null}><AudienceTabs /></Suspense>
        </div>
        <div className="hidden flex-1 md:block"><Suspense fallback={null}><SearchBox /></Suspense></div>
        <div className="ml-auto flex items-center gap-1 text-neutral-300 md:ml-0">
          <Link href="/favourites" aria-label="Favourites" className="focus-ring relative rounded-full p-2.5 transition hover:bg-white/10 hover:text-white"><HeartIcon /><FavCount /></Link>
          <Link href="/favourites" aria-label="Account" className="focus-ring hidden rounded-full p-2.5 transition hover:bg-white/10 hover:text-white sm:block"><UserIcon /></Link>
          <Link href="/favourites" aria-label="Bag" className="focus-ring rounded-full p-2.5 transition hover:bg-white/10 hover:text-white"><BagIcon /></Link>
        </div>
      </div>
      <div className="container-x pb-3 md:hidden"><Suspense fallback={null}><SearchBox /></Suspense></div>
      <Suspense fallback={<div className="h-11 border-t border-line" />}><Nav /></Suspense>
    </header>
  );
}

export function PromoStrip() {
  return (
    <div className="bg-lime text-black">
      <div className="container-x flex flex-wrap items-center justify-center gap-x-4 gap-y-1 py-2.5 text-center text-[13px] font-bold uppercase tracking-wide">
        <span>Thousands of football products</span>
        <Link href="/brands" className="focus-ring rounded-full bg-black px-3 py-1 text-[11px] text-lime transition hover:bg-neutral-800">Shop by brand</Link>
      </div>
    </div>
  );
}

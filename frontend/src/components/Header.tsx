import Link from "next/link";
import { Suspense } from "react";
import { BagIcon, HeartIcon, UserIcon } from "./Icons";
import { FavCount } from "./Fav";
import { SearchBox } from "./SearchBox";
import { Nav } from "./Nav";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="Athletica home" className={`font-display text-[30px] font-extrabold uppercase leading-none tracking-tight ${className}`}>
      <span className="text-white">Athlet</span><span className="text-lime">ica</span>
    </Link>
  );
}

export function Header({ categories }: { categories: { slug: string; label: string }[] }) {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink/90 backdrop-blur-xl">
      <div className="flex items-center gap-4 px-4 py-3 md:h-20 md:gap-8 md:px-6 md:py-0">
        <div className="flex items-center gap-5">
          <Logo />
        </div>
        <div className="hidden flex-1 justify-center md:flex"><div className="w-full max-w-[750px]"><Suspense fallback={null}><SearchBox /></Suspense></div></div>
        <div className="ml-auto flex items-center gap-1 text-neutral-300 md:ml-0">
          <Link href="/favourites" aria-label="Favourites" className="focus-ring relative rounded-full p-2.5 transition hover:bg-white/10 hover:text-white"><HeartIcon /><FavCount /></Link>
          <Link href="/favourites" aria-label="Account" className="focus-ring hidden rounded-full p-2.5 transition hover:bg-white/10 hover:text-white sm:block"><UserIcon /></Link>
          <Link href="/favourites" aria-label="Bag" className="focus-ring rounded-full p-2.5 transition hover:bg-white/10 hover:text-white"><BagIcon /></Link>
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden"><Suspense fallback={null}><SearchBox /></Suspense></div>
      <Suspense fallback={<div className="h-11 border-t border-line" />}><Nav categories={categories} /></Suspense>
    </header>
  );
}

export function PromoStrip({ text, button, href }: { text: string; button: string; href: string }) {
  if (!text) return null;
  return (
    <div className="bg-lime text-black">
      <div className="container-x flex flex-wrap items-center justify-center gap-x-4 gap-y-1 py-2 text-center md:h-10 md:py-0 text-[13px] font-bold uppercase tracking-wide">
        <span>{text}</span>
        {button && href && <Link href={href} className="focus-ring rounded-full bg-black px-3 py-1 text-[11px] text-lime transition hover:bg-neutral-800">{button}</Link>}
      </div>
    </div>
  );
}

import Link from "next/link";
import { Logo } from "./Header";
import type { Category } from "@/lib/data";

export function Footer({ categories }: { categories: readonly Category[] }) {
  return (
    <footer className="mt-24 border-t border-line bg-panel">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">Boots, jerseys, gloves and gear from the brands you play in. Built for the game, styled for the street.</p>
        </div>
        <div>
          <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white">Shop</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {categories.slice(0, 6).map((c) => <li key={c.slug}><Link className="transition hover:text-lime" href={`/c/${c.slug}`}>{c.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white">More</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {categories.slice(6).map((c) => <li key={c.slug}><Link className="transition hover:text-lime" href={`/c/${c.slug}`}>{c.label}</Link></li>)}
            <li><Link className="transition hover:text-lime" href="/brands">All brands</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white">Stay in the game</h3>
          <p className="mt-3 text-sm text-muted">New drops and kit releases, straight to your inbox.</p>
          <form className="mt-4 flex overflow-hidden rounded-full border border-line bg-ink focus-within:border-lime" action="#">
            <input type="email" required placeholder="Your email" aria-label="Email" className="w-full bg-transparent px-4 py-2.5 text-sm outline-none placeholder:text-neutral-600" />
            <button className="m-1 rounded-full bg-lime px-4 text-sm font-bold text-black transition hover:bg-lime-dim">Join</button>
          </form>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-neutral-600">© {new Date().getFullYear()} Athletica. All rights reserved.</div>
    </footer>
  );
}

"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const ITEMS = [
  ["Boots", "/c/boots"], ["Multi-Stud", "/c/multi-stud-boots"], ["Indoor Shoes", "/c/indoor-shoes"], ["Shin Guards", "/c/shin-guards"],
  ["Balls", "/c/balls"], ["Goalkeeper Gloves", "/c/goalkeeper-gloves"], ["Socks", "/c/socks"], ["Jerseys", "/c/jerseys"],
  ["Kits", "/c/kits"], ["Apparel", "/c/apparel"], ["Accessories", "/c/accessories"], ["Brands", "/brands"],
] as const;

function useKids() {
  const p = usePathname();
  const sp = useSearchParams();
  return p.startsWith("/kids") || sp.get("a") === "k";
}

export function AudienceTabs() {
  const kids = useKids();
  const tab = (on: boolean) => `focus-ring rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wide transition ${on ? "bg-lime text-black" : "text-neutral-400 hover:text-white"}`;
  return (
    <div className="hidden items-center rounded-full border border-line bg-panel p-0.5 sm:flex">
      <Link href="/" className={tab(!kids)}>Adults</Link>
      <Link href="/kids" className={tab(kids)}>Kids</Link>
    </div>
  );
}

export function Nav() {
  const kids = useKids();
  const path = usePathname();
  return (
    <nav aria-label="Categories" className="border-t border-line">
      <ul className="container-x no-scrollbar flex gap-1 overflow-x-auto py-1">
        {ITEMS.map(([label, to]) => {
          const active = path === to || path.startsWith(to + "/");
          const link = kids && to.startsWith("/c/") ? `${to}?a=k` : to;
          return (
            <li key={to} className="shrink-0">
              <Link href={link} className={`focus-ring relative block px-3.5 py-2.5 text-[13px] font-semibold uppercase tracking-wide transition ${active ? "text-lime" : "text-neutral-300 hover:text-white"}`}>
                {label}
                <span className={`absolute inset-x-3.5 -bottom-px h-0.5 rounded bg-lime transition ${active ? "opacity-100" : "opacity-0"}`} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

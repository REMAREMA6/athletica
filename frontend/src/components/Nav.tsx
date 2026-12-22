"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav({ categories }: { categories: { slug: string; label: string }[] }) {
  const path = usePathname();
  const items = [...categories.map((c) => [c.label, `/c/${c.slug}`]), ["Brands", "/brands"]];
  return (
    <nav aria-label="Categories" className="border-t border-line">
      <ul className="no-scrollbar flex gap-1 overflow-x-auto px-4 md:h-[52px] md:items-center md:px-6 lg:justify-center">
        {items.map(([label, to]) => {
          const active = path === to || path.startsWith(to + "/");
          const link = to;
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

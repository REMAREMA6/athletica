"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

const Ctx = createContext<{ open: boolean; set: (v: boolean) => void }>({ open: false, set: () => {} });

/** Phone: filters stay hidden until "Filter" is tapped (full-screen panel). Desktop: always shown in the side column. */
export function FilterProvider({ children }: { children: ReactNode }) {
  const [open, set] = useState(false);
  return <Ctx.Provider value={{ open, set }}>{children}</Ctx.Provider>;
}

export function FilterButton({ active }: { active: number }) {
  const { set } = useContext(Ctx);
  return (
    <button type="button" onClick={() => set(true)} data-filter-open
      className="focus-ring flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-2 text-sm font-semibold lg:hidden">
      Filter{active > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1 text-xs font-bold text-black">{active}</span>}
    </button>
  );
}

export function FilterPanel({ count, children }: { count: string; children: ReactNode }) {
  const { open, set } = useContext(Ctx);
  return (
    <div data-filter-panel data-open={open}
      className={open ? "fixed inset-0 z-[60] overflow-y-auto bg-ink p-5 lg:static lg:z-auto lg:overflow-visible lg:bg-transparent lg:p-0" : "hidden lg:block"}>
      <div className="mb-2 flex items-center justify-between lg:hidden">
        <p className="font-display text-2xl font-bold uppercase">Filter</p>
        <button type="button" onClick={() => set(false)} aria-label="Close filters" className="focus-ring rounded-full border border-line px-4 py-1.5 text-sm font-semibold">Close</button>
      </div>
      {children}
      <button type="button" onClick={() => set(false)} className="sticky bottom-0 mt-4 w-full rounded-full bg-lime py-3 text-sm font-bold text-black lg:hidden">Show {count}</button>
    </div>
  );
}

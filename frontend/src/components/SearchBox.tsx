"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "./Icons";

export function SearchBox() {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  return (
    <form
      role="search"
      onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}
      className="group flex w-full items-center overflow-hidden rounded-full border border-line bg-panel transition focus-within:border-lime focus-within:lime-glow"
    >
      <span className="pl-4 text-neutral-500"><SearchIcon /></span>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search boots, jerseys, gloves, brands…"
        aria-label="Search the store"
        className="w-full bg-transparent px-3 py-2.5 text-sm text-white outline-none placeholder:text-neutral-500"
      />
      <button className="focus-ring m-1 rounded-full bg-lime px-5 py-1.5 text-sm font-bold text-black transition hover:bg-lime-dim">Search</button>
    </form>
  );
}

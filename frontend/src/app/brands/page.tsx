import Link from "next/link";
import { brands, brandSlug, img, liveCards } from "@/lib/data";
import { loadStore } from "@/lib/store";
export const metadata = { title: "Brands" };
export default async function Page() {
  await loadStore();
  const top = brands().slice(0, 60);
  return (
    <div className="container-x pt-8">
      <h1 className="font-display text-5xl font-extrabold uppercase md:text-6xl">Brands</h1>
      <p className="mt-3 text-sm text-muted">Shop by the names you play in.</p>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {top.map(([b, n]) => {
          const sample = liveCards().find((c) => c.b === b);
          return (
            <Link key={b} href={`/brand/${brandSlug(b)}`} className="group focus-ring relative overflow-hidden rounded-2xl border border-line bg-panel p-5 transition hover:border-lime">
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {sample && <img src={img(sample.m, 400)} alt="" loading="lazy" className="h-full w-full object-contain p-3 transition duration-500 group-hover:scale-105" />}
              </div>
              <div className="mt-4 flex items-end justify-between">
                <span className="font-display text-2xl font-bold uppercase">{b}</span>
                <span className="text-xs text-muted">{n} products</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

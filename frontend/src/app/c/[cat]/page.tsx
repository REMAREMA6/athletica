import { loadStore } from "@/lib/store";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { categories, brandSlug } from "@/lib/data";
import { Listing } from "@/components/Listing";

type P = { params: Promise<{ cat: string }>; searchParams: Promise<Record<string, string | undefined>> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  await loadStore();
  const { cat } = await params;
  const c = categories().find((x) => x.slug === cat);
  return { title: c?.label ?? "Shop" };
}
export default async function Page({ params, searchParams }: P) {
  await loadStore();
  const { cat } = await params;
  const c = categories().find((x) => x.slug === cat);
  if (!c) notFound();
  const sp = await searchParams;
  const kids = sp.a === "k";
  return (
    <Listing base={`/c/${c.slug}`} fixed={{ cat: c.slug }} sp={sp} title={kids ? `Kids ${c.label}` : c.label} intro={c.intro}
      crumbs={[[c.label]]} brandHref={(b) => `/c/${c.slug}/${brandSlug(b)}`} />
  );
}

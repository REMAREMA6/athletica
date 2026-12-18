import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CATEGORIES, brandInCatFromSlug } from "@/lib/data";
import { Listing } from "@/components/Listing";

type P = { params: Promise<{ cat: string; brand: string }>; searchParams: Promise<Record<string, string | undefined>> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { cat, brand } = await params;
  const c = CATEGORIES.find((x) => x.slug === cat);
  const b = c && brandInCatFromSlug(cat, brand);
  return { title: c && b ? `${b} ${c.label}` : "Shop" };
}
export default async function Page({ params, searchParams }: P) {
  const { cat, brand } = await params;
  const c = CATEGORIES.find((x) => x.slug === cat);
  const b = c && brandInCatFromSlug(cat, brand);
  if (!c || !b) notFound();
  const sp = await searchParams;
  return (
    <Listing base={`/c/${c.slug}/${brand}`} fixed={{ cat: c.slug, brand: b }} sp={sp} title={`${b} ${c.label}`}
      intro={`${c.label} from ${b}. Pick a model to narrow it down.`} crumbs={[[c.label, `/c/${c.slug}`], [b]]} hide={["brand"]} />
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CATEGORIES } from "@/lib/data";
import { Listing } from "@/components/Listing";

type P = { params: Promise<{ cat: string }>; searchParams: Promise<Record<string, string | undefined>> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { cat } = await params;
  const c = CATEGORIES.find((x) => x.slug === cat);
  return { title: c?.label ?? "Shop" };
}
export default async function Page({ params, searchParams }: P) {
  const { cat } = await params;
  const c = CATEGORIES.find((x) => x.slug === cat);
  if (!c) notFound();
  const sp = await searchParams;
  const kids = sp.a === "k";
  return (
    <Listing base={`/c/${c.slug}`} fixed={{ cat: c.slug }} sp={sp} title={kids ? `Kids ${c.label}` : c.label} intro={c.intro}
      crumbs={[[c.label]]} hide={c.slug === "boots" || c.slug === "multi-stud-boots" || c.slug === "indoor-shoes" ? [] : ["traction"]} />
  );
}

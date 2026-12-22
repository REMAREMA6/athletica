import { notFound } from "next/navigation";
import { brandFromSlug } from "@/lib/data";
import { loadStore } from "@/lib/store";
import { Listing } from "@/components/Listing";

type P = { params: Promise<{ brand: string }>; searchParams: Promise<Record<string, string | undefined>> };
export default async function Page({ params, searchParams }: P) {
  await loadStore();
  const { brand: slug } = await params;
  const b = brandFromSlug(slug);
  if (!b) notFound();
  const sp = await searchParams;
  return <Listing base={`/brand/${slug}`} fixed={{ brand: b }} sp={sp} title={b} intro={`Everything from ${b} — boots, kits, gear and more.`} crumbs={[["Brands", "/brands"], [b]]} hide={["brand"]} />;
}

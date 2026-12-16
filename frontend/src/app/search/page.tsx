import { Listing } from "@/components/Listing";
export const metadata = { title: "Search" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  return <Listing base="/search" fixed={{ q }} sp={sp} title={q ? `Results for “${q}”` : "Search"} crumbs={[["Search"]]} hide={["traction"]} />;
}

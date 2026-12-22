import { NextResponse } from "next/server";
import { countClick, getSaved } from "@/lib/office";

// Counts a click, then sends the shopper to the affiliate link saved in the office.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = (await getSaved(true)).products.find((x) => x.slug === slug);
  if (!p?.affiliate_url || p.hidden || p.deleted) return NextResponse.redirect(new URL(`/p/${encodeURIComponent(slug)}`, req.url), 302);
  await countClick(slug);
  const res = NextResponse.redirect(p.affiliate_url, 302);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

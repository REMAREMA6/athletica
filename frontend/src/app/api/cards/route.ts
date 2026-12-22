import { NextResponse } from "next/server";
import { liveCards } from "@/lib/data";
import { loadStore } from "@/lib/store";

export async function GET(req: Request) {
  await loadStore();
  const slugs = (new URL(req.url).searchParams.get("slugs") ?? "").split(",").filter(Boolean).slice(0, 200);
  const map = new Map(liveCards().map((c) => [c.s, c]));
  return NextResponse.json(slugs.map((s) => map.get(s)).filter(Boolean));
}

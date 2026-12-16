import { NextResponse } from "next/server";
import { catalog } from "@/lib/data";

export function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") ?? "").split(",").filter(Boolean).slice(0, 200);
  const map = new Map(catalog.map((c) => [c.s, c]));
  return NextResponse.json(slugs.map((s) => map.get(s)).filter(Boolean));
}

import { getImage } from "@/lib/office";

// Pictures uploaded in the office.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const picture = await getImage((await params).id);
  if (!picture) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(picture.bytes), {
    headers: { "Content-Type": picture.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}

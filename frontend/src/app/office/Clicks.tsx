import Link from "next/link";
import { productFor } from "@/lib/data";
import { getClicks, getSaved } from "@/lib/office";

export async function Clicks() {
  const [{ products }, clicks] = await Promise.all([getSaved(true), getClicks()]);
  if (!clicks) return <p role="alert" className="text-sm text-red-400">The click counts could not be read.</p>;
  const links = new Map(products.filter((p) => p.affiliate_url).map((p) => [p.slug, p.affiliate_url!]));
  const counted = new Map(clicks.map((c) => [c.slug, c]));
  const slugs = [...new Set([...clicks.map((c) => c.slug), ...links.keys()])];
  if (!slugs.length) return <p className="text-sm text-muted">No affiliate links yet. Add one on a product.</p>;
  return (
    <table className="w-full text-left text-sm">
      <thead className="text-muted"><tr><th className="py-2">Product</th><th>Last 7 days</th><th>All time</th></tr></thead>
      <tbody>
        {slugs.map((s) => (
          <tr key={s} className="border-t border-line">
            <td className="py-3 pr-3">
              <Link href={`/office?p=${s}`} className="hover:text-lime">{productFor(s, products.find((p) => p.slug === s))?.n ?? s}</Link>
              <span className="block break-all text-xs text-muted">{links.get(s) ?? "Link removed"}</span>
            </td>
            <td>{counted.get(s)?.week ?? 0}</td>
            <td>{counted.get(s)?.total ?? 0}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

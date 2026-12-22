import { getSaved } from "@/lib/office";
import { CATEGORIES, type CategoryChange } from "@/lib/data";
import { saveCategories } from "./actions";
import { Notice } from "./Notice";
import { button, card, input, plain } from "./ui";

export async function Categories({ saved, error }: { saved?: string; error?: string }) {
  const changes = ((await getSaved(true)).settings.categories as CategoryChange[] | undefined) ?? [];
  const rows = CATEGORIES.map((c, i) => {
    const change = changes.find((x) => x.slug === c.slug);
    return { slug: c.slug, label: change?.label ?? c.label, order: change?.order ?? i + 1 };
  }).sort((a, b) => a.order - b.order);

  return (
    <form action={saveCategories} key={JSON.stringify(rows)} className={`max-w-xl ${card}`}>
      <Notice saved={saved} error={error} />
      {rows.map((r) => (
        <div key={r.slug} className="grid grid-cols-[80px_1fr] gap-3">
          <label className="block text-xs text-muted">Order<input name={`order_${r.slug}`} type="number" min="1" defaultValue={r.order} className={input} /></label>
          <label className="block text-xs text-muted">{r.slug}<input name={`label_${r.slug}`} defaultValue={r.label} className={input} /></label>
        </div>
      ))}
      <button className={button}>Save</button>
      <button name="reset" value="1" className={`ml-4 ${plain}`}>Put the original back</button>
    </form>
  );
}

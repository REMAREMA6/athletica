import Link from "next/link";
import { getSaved } from "@/lib/office";
import { ANNOUNCEMENT, BANNERS, HERO, type Announcement, type BannerKey, type Slide, type Tile } from "@/lib/banners";
import { saveAnnouncement, saveBanners } from "./actions";
import { Notice } from "./Notice";
import { button, card, input, plain } from "./ui";

const NAMES: Record<BannerKey, string> = {
  brands: "Brands row", featured: "Featured models", clubs: "Clubs", style: "Style", spain: "Spanish clubs", women: "Women",
  nations: "National teams", balls: "Balls", gloves: "Gloves", futsalAdidas: "Futsal adidas", futsalNike: "Futsal Nike", turf: "Turf",
};

export async function HomeContent({ part = "announcement", saved, error }: { part?: string; saved?: string; error?: string }) {
  const { settings } = await getSaved(true);
  const parts: [string, string][] = [["announcement", "Announcement"], ["hero", "Top slides"], ...(Object.entries(NAMES))];
  const banner = part in BANNERS ? (part as BannerKey) : null;
  const a = (settings.announcement as Announcement | undefined) ?? ANNOUNCEMENT;
  const rows: (Tile & Partial<Slide>)[] = part === "hero"
    ? (settings.hero as Slide[] | undefined) ?? HERO
    : banner ? (settings[`banners:${banner}`] as Tile[] | undefined) ?? BANNERS[banner] : [];

  return (
    <>
      <nav aria-label="Home page parts" className="flex flex-wrap gap-2">
        {parts.map(([k, label]) => <Link key={k} href={`/office?tab=home&part=${k}`} className={`rounded-full border px-4 py-2 text-sm ${k === part ? "border-lime text-lime" : "border-line"}`}>{label}</Link>)}
      </nav>

      {part === "announcement" ? (
        <form action={saveAnnouncement} key={JSON.stringify(a)} className={`max-w-xl ${card}`}>
          <Notice saved={saved} error={error} />
          <label className="block text-sm">Text (leave empty to remove the strip)<input name="text" defaultValue={a.text} className={input} /></label>
          <label className="block text-sm">Button<input name="button" defaultValue={a.button} className={input} /></label>
          <label className="block text-sm">Button link<input name="href" defaultValue={a.href} className={input} /></label>
          <button className={button}>Save</button>
          <button name="reset" value="1" className={`ml-4 ${plain}`}>Put the original back</button>
        </form>
      ) : rows.length > 0 && (
        <form action={saveBanners} key={part + JSON.stringify(rows)} className="max-w-3xl space-y-4">
          <Notice saved={saved} error={error} />
          <input type="hidden" name="part" value={part} />
          <p className="text-sm text-muted">To remove one, clear its title. To add one, fill the empty box at the end.</p>
          {[...rows, { title: "", href: "", photo: "" } as Tile & Partial<Slide>].map((r, i) => (
            <fieldset key={i} className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-[120px_1fr]">
              {r.photo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={r.photo} alt="" className="aspect-video w-full rounded-lg object-cover" />
                : <span className="grid aspect-video place-items-center rounded-lg border border-dashed border-line text-xs text-muted">New</span>}
              <div className="space-y-2">
                <label className="block text-sm">Title<input name={`title_${i}`} defaultValue={r.title} className={input} /></label>
                <label className="block text-sm">Link<input name={`href_${i}`} defaultValue={r.href} className={input} /></label>
                <label className="block text-sm">Picture address<input name={`photo_${i}`} defaultValue={r.photo} className={input} /></label>
                {part === "hero" && (
                  <>
                    <label className="block text-sm">Sentence<input name={`text_${i}`} defaultValue={r.text ?? ""} className={input} /></label>
                    <label className="block text-sm">Button<input name={`cta_${i}`} defaultValue={r.cta ?? ""} className={input} /></label>
                  </>
                )}
              </div>
            </fieldset>
          ))}
          <button className={button}>Save</button>
          <button name="reset" value="1" className={`ml-4 ${plain}`}>Put the original back</button>
        </form>
      )}
    </>
  );
}

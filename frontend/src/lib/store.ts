import "server-only";
import { getSaved } from "./office";
import { applyOffice, type CategoryChange } from "./data";
import { BANNERS, HERO, ANNOUNCEMENT, type Announcement, type BannerKey, type Slide, type Tile } from "./banners";

/** Reads what the office saved and applies it. Call it before using anything from data.ts on a store page. */
export async function loadStore() {
  const { products, settings } = await getSaved();
  applyOffice(products, settings.categories as CategoryChange[] | undefined);
  const banners = Object.fromEntries(
    Object.entries(BANNERS).map(([k, original]) => [k, (settings[`banners:${k}`] as Tile[] | undefined) ?? original]),
  ) as Record<BannerKey, Tile[]>;
  return {
    products,
    banners,
    hero: (settings.hero as Slide[] | undefined) ?? HERO,
    announcement: (settings.announcement as Announcement | undefined) ?? ANNOUNCEMENT,
  };
}

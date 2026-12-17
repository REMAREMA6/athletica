import { pick, pickRe, type Card, type Filters } from "@/lib/data";
import { BANNERS, PHOTO } from "@/lib/banners";
import { Hero, type Slide } from "./Hero";
import { Row } from "./Row";
import { BannerRow } from "./BannerRow";
import { ProductCard } from "./ProductCard";

const A: Filters = { aud: "a" };
type PRow = { title: string; more: string; f?: Filters; re?: RegExp };
const q = (s: string) => `/search?q=${encodeURIComponent(s)}`;

function Products({ r }: { r: PRow }) {
  const f = { ...A, ...r.f };
  const items: Card[] = r.re ? pickRe(f, r.re, 12) : pick(f, 12);
  if (items.length < 4) return null;
  return (
    <Row title={r.title} more={r.more}>
      {items.map((it) => <div key={it.s} className="w-[44vw] shrink-0 snap-start sm:w-[calc((100%-20px)/3)] md:w-[calc((100%-30px)/4)] lg:w-[calc((100%-40px)/5)] xl:w-[calc((100%-50px)/6)]"><ProductCard p={it} compact /></div>)}
    </Row>
  );
}

export function Home() {
  const big = (p: string) => p.replace("w=900", "w=1800");
  const slides: Slide[] = [
    { title: "Born to fly", text: "Boots built for speed from Nike, adidas, Puma and more.", cta: "Shop boots", href: "/c/boots", photo: big(PHOTO.whiteBoots) },
    { title: "Own the pitch", text: "The new season’s boots, ready for every surface.", cta: "Shop Nike", href: "/brand/nike", photo: big(PHOTO.cleatsNight) },
    { title: "Match day ready", text: "Club and national team jerseys, home, away and retro.", cta: "Shop jerseys", href: "/c/jerseys", photo: big(PHOTO.stadium) },
    { title: "Safe hands", text: "Goalkeeper gloves with the grip to hold on to everything.", cta: "Shop gloves", href: "/c/goalkeeper-gloves", photo: big(PHOTO.keeper) },
    { title: "Play for the crowd", text: "Balls, kits and gear for the biggest nights.", cta: "Shop balls", href: "/c/balls", photo: big(PHOTO.crowd) },
  ];
  const nat = /spain|españa|argentina|france|brazil|germany|portugal|italy|netherlands|england/i;
  return (
    <>
      <Hero slides={slides} />
      <BannerRow tiles={BANNERS.brands} />
      <BannerRow tiles={BANNERS.featured} shape="tall" />
      <Products r={{ title: "Boots", more: "/c/boots", f: { cat: "boots" } }} />
      <BannerRow tiles={BANNERS.clubs} />
      <Products r={{ title: "Sweatshirts", more: "/c/apparel", f: { cat: "apparel" }, re: /sweat|hood|jacket|fleece|pullover|crew/i }} />
      <Products r={{ title: "Training wear", more: "/c/apparel", f: { cat: "apparel" }, re: /training|tracksuit|track/i }} />
      <BannerRow tiles={BANNERS.style} />
      <Products r={{ title: "adidas Originals", more: q("originals"), f: { brand: "adidas" }, re: /originals/i }} />
      <Products r={{ title: "Nike T90", more: q("t90"), f: { brand: "Nike" }, re: /t90|total 90/i }} />
      <BannerRow tiles={BANNERS.spain} />
      <Products r={{ title: "Pre-match shirts", more: q("pre-match"), re: /pre-?match/i }} />
      <Products r={{ title: "Training trousers", more: "/c/apparel", f: { cat: "apparel" }, re: /pant|trouser|short|jogger/i }} />
      <BannerRow tiles={BANNERS.women} shape="card" />
      <Products r={{ title: "Women’s balls", more: "/c/balls", f: { cat: "balls", aud: undefined }, re: /women|ucl|champions|femin/i }} />
      <Products r={{ title: "Women’s boots", more: "/c/boots?gender=Women", f: { cat: "boots", gender: "Women" } }} />
      <BannerRow tiles={BANNERS.nations} />
      <Products r={{ title: "Spain kit", more: q("spain"), f: { cat: "jerseys" }, re: /spain|españa/i }} />
      <Products r={{ title: "Argentina kit", more: q("argentina"), f: { cat: "jerseys" }, re: /argentina/i }} />
      <Products r={{ title: "National team pre-match", more: q("pre-match"), re: new RegExp(`(?=.*pre-?match)(?=.*(${nat.source}))`, "i") }} />
      <BannerRow tiles={BANNERS.balls} shape="half" />
      <Products r={{ title: "Balls", more: "/c/balls", f: { cat: "balls" } }} />
      <Products r={{ title: "Shin guards", more: "/c/shin-guards", f: { cat: "shin-guards" } }} />
      <BannerRow tiles={BANNERS.gloves} shape="half" />
      <Products r={{ title: "Goalkeeper gloves", more: "/c/goalkeeper-gloves", f: { cat: "goalkeeper-gloves" } }} />
      <Products r={{ title: "Goalkeeper wear", more: q("goalkeeper"), re: /goalkeeper|\bgk\b/i, f: {} }} />
      <BannerRow tiles={BANNERS.futsalAdidas} shape="half" />
      <BannerRow tiles={BANNERS.futsalNike} shape="half" />
      <Products r={{ title: "Futsal shoes", more: "/c/indoor-shoes", f: { cat: "indoor-shoes" } }} />
      <BannerRow tiles={BANNERS.turf} shape="half" />
      <Products r={{ title: "Multi-stud boots", more: "/c/multi-stud-boots", f: { cat: "multi-stud-boots" } }} />
      <Products r={{ title: "Accessories", more: "/c/accessories", f: { cat: "accessories" } }} />
      <Products r={{ title: "Trophies", more: q("trophy"), f: { aud: undefined }, re: /trophy|trofeo/i }} />
      <Products r={{ title: "Gift cards", more: q("gift"), f: { aud: undefined }, re: /gift/i }} />
      <section className="home-col mt-10 text-center">
        <p className="font-display text-3xl font-extrabold uppercase text-lime md:text-4xl">The biggest football store around</p>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted">Boots, kits, gloves, balls and gear from the brands you play in.</p>
      </section>
    </>
  );
}

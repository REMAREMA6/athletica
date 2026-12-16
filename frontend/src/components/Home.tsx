import { find, img, pick, pickRe, type Card, type Filters } from "@/lib/data";
import { BANNERS } from "@/lib/banners";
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
      {items.map((it) => <div key={it.s} className="w-[44vw] shrink-0 snap-start sm:w-[230px] lg:w-[238px]"><ProductCard p={it} /></div>)}
    </Row>
  );
}

export function Home() {
  const boot = (re: RegExp) => find(re, { ...A, cat: "boots" }) ?? pick({ ...A, cat: "boots" }, 1)[0];
  const slides: Slide[] = [
    { kicker: "New season", title: "Own\nthe pitch", text: "adidas Predator — control and precision built into every touch.", cta: "Shop adidas", href: "/brand/adidas", image: img(boot(/predator/i).m, 1000) },
    { kicker: "Speed", title: "Born\nto fly", text: "Nike Mercurial — lightweight and explosive for the fastest players.", cta: "Shop Nike", href: "/brand/nike", image: img(boot(/mercurial/i).m, 1000) },
    { kicker: "Touch", title: "Feel\nthe ball", text: "Nike Tiempo — soft leather and a classic first touch.", cta: "Shop Tiempo", href: q("tiempo"), image: img(boot(/tiempo/i).m, 1000) },
    { kicker: "Precision", title: "Play\nit sharp", text: "Puma Future and Ultra — fast, flexible and made to win.", cta: "Shop Puma", href: "/brand/puma", image: img(boot(/future|ultra/i).m, 1000) },
    { kicker: "Classics", title: "Never\nout of style", text: "Copa, King and the boots that never go out of fashion.", cta: "Shop boots", href: "/c/boots", image: img(boot(/copa|king/i).m, 1000) },
  ];
  const nat = /spain|españa|argentina|france|brazil|germany|portugal|italy|netherlands|england/i;
  return (
    <>
      <Hero slides={slides} />
      <BannerRow tiles={BANNERS.brands} />
      <BannerRow tiles={BANNERS.featured} />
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
      <BannerRow tiles={BANNERS.women} />
      <Products r={{ title: "Women’s balls", more: "/c/balls", f: { cat: "balls" }, re: /women|ucl|femin/i }} />
      <Products r={{ title: "Women’s boots", more: "/c/boots?gender=Women", f: { cat: "boots", gender: "Women" } }} />
      <BannerRow tiles={BANNERS.nations} />
      <Products r={{ title: "Spain kit", more: q("spain"), f: { cat: "jerseys" }, re: /spain|españa/i }} />
      <Products r={{ title: "Argentina kit", more: q("argentina"), f: { cat: "jerseys" }, re: /argentina/i }} />
      <Products r={{ title: "National team pre-match", more: q("pre-match"), re: new RegExp(`(?=.*pre-?match)(?=.*(${nat.source}))`, "i") }} />
      <BannerRow tiles={BANNERS.balls} big />
      <Products r={{ title: "Balls", more: "/c/balls", f: { cat: "balls" } }} />
      <Products r={{ title: "Shin guards", more: "/c/shin-guards", f: { cat: "shin-guards" } }} />
      <BannerRow tiles={BANNERS.gloves} />
      <Products r={{ title: "Goalkeeper gloves", more: "/c/goalkeeper-gloves", f: { cat: "goalkeeper-gloves" } }} />
      <Products r={{ title: "Goalkeeper wear", more: q("goalkeeper"), re: /goalkeeper|\bgk\b/i, f: {} }} />
      <BannerRow tiles={BANNERS.futsal} />
      <Products r={{ title: "Futsal shoes", more: "/c/indoor-shoes", f: { cat: "indoor-shoes" } }} />
      <BannerRow tiles={BANNERS.turf} big />
      <Products r={{ title: "Multi-stud boots", more: "/c/multi-stud-boots", f: { cat: "multi-stud-boots" } }} />
      <Products r={{ title: "Accessories", more: "/c/accessories", f: { cat: "accessories" } }} />
      <section className="container-x mt-16 text-center">
        <p className="font-display text-3xl font-extrabold uppercase text-lime md:text-4xl">The biggest football store around</p>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted">Boots, kits, gloves, balls and gear from the brands you play in.</p>
      </section>
    </>
  );
}

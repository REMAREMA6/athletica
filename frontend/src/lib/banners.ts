// Football photos from Unsplash (free to use). Used wherever a banner has no image of its own.
const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;
export const PHOTO = {
  cleatsNight: u("photo-1792004924087-abbe572131ff"),
  whiteBoots: u("photo-1584385154237-bd214e10f671"),
  crowd: u("photo-1794885200580-0386af7c9e9f"),
  packed: u("photo-1767916732786-a83902ffc25c"),
  stadium: u("photo-1556816214-6d16c62fbbf6"),
  keeper: u("photo-1775005968080-abcc8d960053"),
  keeperKick: u("photo-1787749284833-d0be885e4b0e"),
  keeperRed: u("photo-1611122261270-3171e87a5567"),
};
export type Tile = { title: string; href: string; photo: string };
const s = (q: string) => `/search?q=${encodeURIComponent(q)}`;
const P = PHOTO;
const club = (t: string, photo: string): Tile => ({ title: t, href: s(t), photo });

export const BANNERS = {
  brands: [
    { title: "adidas boots", href: "/brand/adidas", photo: P.cleatsNight }, { title: "Nike boots", href: "/brand/nike", photo: P.whiteBoots },
    { title: "Puma boots", href: "/brand/puma", photo: P.cleatsNight }, { title: "New Balance boots", href: "/brand/new-balance", photo: P.whiteBoots },
    { title: "Mizuno boots", href: "/brand/mizuno", photo: P.cleatsNight }, { title: "Joma boots", href: "/brand/joma", photo: P.whiteBoots },
  ] as Tile[],
  featured: [
    { title: "Nike Mercurial", href: s("mercurial"), photo: P.whiteBoots }, { title: "adidas Predator", href: s("predator"), photo: P.cleatsNight },
    { title: "Barcelona", href: s("barcelona"), photo: P.packed }, { title: "Real Madrid", href: s("real madrid"), photo: P.crowd },
    { title: "Spain", href: s("spain"), photo: P.stadium }, { title: "Match balls", href: "/c/balls", photo: P.cleatsNight },
  ] as Tile[],
  clubs: [club("Manchester City", P.crowd), club("Arsenal", P.packed), club("Liverpool", P.stadium), club("PSG", P.crowd), club("Manchester United", P.packed), club("Bayern", P.stadium)],
  style: [
    { title: "Real Madrid", href: s("real madrid"), photo: P.stadium }, { title: "adidas Originals", href: s("originals"), photo: P.cleatsNight },
    { title: "Nike Total 90", href: s("t90"), photo: P.whiteBoots }, { title: "Barcelona training", href: s("barcelona training"), photo: P.packed },
    { title: "Real Madrid training", href: s("real madrid training"), photo: P.crowd }, { title: "Chelsea", href: s("chelsea"), photo: P.packed },
  ] as Tile[],
  spain: [club("Barcelona", P.packed), club("Real Madrid", P.crowd), club("Atlético Madrid", P.stadium), club("Valencia", P.crowd), club("Sevilla", P.packed), club("Athletic Club", P.stadium)],
  women: [
    { title: "Women’s jerseys", href: "/c/jerseys?gender=Women", photo: P.stadium }, { title: "Women’s boots", href: "/c/boots?gender=Women", photo: P.cleatsNight },
    { title: "Women’s apparel", href: "/c/apparel?gender=Women", photo: P.crowd }, { title: "Women’s socks", href: "/c/socks?gender=Women", photo: P.packed },
  ] as Tile[],
  nations: [club("Spain", P.stadium), club("Argentina", P.crowd), club("France", P.packed), club("Brazil", P.stadium), club("Germany", P.crowd), club("Portugal", P.packed)],
  balls: [
    { title: "Match balls", href: "/c/balls", photo: P.cleatsNight }, { title: "adidas balls", href: "/c/balls?brand=adidas", photo: P.stadium },
  ] as Tile[],
  gloves: [
    { title: "Reusch gloves", href: "/c/goalkeeper-gloves?brand=Reusch", photo: P.keeper }, { title: "adidas gloves", href: "/c/goalkeeper-gloves?brand=adidas", photo: P.keeperKick },
    { title: "Puma gloves", href: "/c/goalkeeper-gloves?brand=Puma", photo: P.keeperRed },
  ] as Tile[],
  futsal: [
    { title: "adidas indoor", href: "/c/indoor-shoes?brand=adidas", photo: P.whiteBoots }, { title: "Munich indoor", href: "/c/indoor-shoes?brand=Munich", photo: P.cleatsNight },
    { title: "Nike indoor", href: "/c/indoor-shoes?brand=Nike", photo: P.whiteBoots }, { title: "Joma indoor", href: "/c/indoor-shoes?brand=Joma", photo: P.cleatsNight },
  ] as Tile[],
  turf: [
    { title: "Puma turf boots", href: "/c/boots?brand=Puma&traction=TF", photo: P.cleatsNight }, { title: "Nike multi-stud", href: "/c/multi-stud-boots?brand=Nike", photo: P.whiteBoots },
  ] as Tile[],
};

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
export type Slide = { title: string; text: string; cta: string; href: string; photo: string };
export type Announcement = { text: string; button: string; href: string };
export const ANNOUNCEMENT: Announcement = { text: "Thousands of football products", button: "Shop by brand", href: "/brands" };
const s = (q: string) => `/search?q=${encodeURIComponent(q)}`;
const P = PHOTO;
const club = (t: string, photo: string): Tile => ({ title: t, href: s(t), photo });

export const BANNERS = {
  brands: [
    { title: "adidas boots", href: "/brand/adidas", photo: u("photo-1762709753434-abea23356eed") },
    { title: "Nike boots", href: "/brand/nike", photo: u("photo-1511886929837-354d827aae26") },
    { title: "Puma boots", href: "/brand/puma", photo: u("photo-1529900748604-07564a03e7a6") },
    { title: "New Balance boots", href: "/brand/new-balance", photo: u("photo-1511426463457-0571e247d816") },
    { title: "Joma boots", href: "/brand/joma", photo: u("photo-1768696082282-df2812a4f7d8") },
    { title: "Mizuno boots", href: "/brand/mizuno", photo: u("photo-1612387049695-637b743f80ad") },
    { title: "Studiamonds boots", href: "/brand/studiamonds", photo: u("photo-1620650663852-9ff13eb84d8f") },
    { title: "Kelme boots", href: "/brand/kelme", photo: u("photo-1597274747316-808c6786c165") },
    { title: "Lotto boots", href: "/brand/lotto", photo: u("photo-1612387605830-d452ad0ab7c2") },
    { title: "Munich boots", href: "/brand/munich", photo: u("photo-1612387049565-d8022fe99fe1") },
    { title: "Errea boots", href: "/brand/errea", photo: u("photo-1774344336133-0823eba3434b") },
    { title: "Diadora boots", href: "/brand/diadora", photo: u("photo-1638027610257-3495ec5ca9e9") },
    { title: "All boots", href: "/c/boots", photo: u("photo-1757656557239-48500ba4fd20") },
  ] as Tile[],
  featured: [
    { title: "Nike Mercurial", href: "/search?q=nike%20mercurial", photo: u("photo-1609250291996-fdebe6020a8f") },
    { title: "adidas Predator", href: "/search?q=adidas%20predator", photo: u("photo-1633306603064-582250e68a1a") },
    { title: "adidas F50", href: "/search?q=adidas%20f50", photo: u("photo-1768696082264-44f14594ca2c") },
    { title: "Nike Phantom", href: "/search?q=nike%20phantom", photo: u("photo-1566321526629-d4abadc2085e") },
    { title: "Puma Future", href: "/search?q=puma%20future", photo: u("photo-1770237711452-037a780f2a87") },
    { title: "Nike Tiempo", href: "/search?q=nike%20tiempo", photo: u("photo-1770237711807-10f1d12d0e9c") },
    { title: "adidas Copa", href: "/search?q=adidas%20copa", photo: u("photo-1770237710456-51eca2e720ee") },
  ] as Tile[],
  clubs: [
    { title: "Manchester City", href: "/search?q=manchester%20city", photo: u("photo-1522778119026-d647f0596c20") },
    { title: "Arsenal", href: "/search?q=arsenal", photo: u("photo-1762013315117-1c8005ad2b41") },
    { title: "Liverpool", href: "/search?q=liverpool", photo: u("photo-1766756467595-fd3f1f62d562") },
    { title: "Manchester United", href: "/search?q=manchester%20united", photo: u("photo-1489944440615-453fc2b6a9a9") },
    { title: "Chelsea", href: "/search?q=chelsea", photo: u("photo-1758227231013-8cff978f1dae") },
    { title: "Tottenham", href: "/search?q=tottenham", photo: u("photo-1771344164616-3582e4dc2f07") },
    { title: "PSG", href: "/search?q=psg", photo: u("photo-1629217855633-79a6925d6c47") },
    { title: "Bayern", href: "/search?q=bayern", photo: u("photo-1779449606935-6856013e1552") },
    { title: "Inter", href: "/search?q=inter", photo: u("photo-1599158150601-1417ebbaafdd") },
    { title: "AC Milan", href: "/search?q=ac%20milan", photo: u("photo-1434648957308-5e6a859697e8") },
    { title: "Juventus", href: "/search?q=juventus", photo: u("photo-1517747614396-d21a78b850e8") },
    { title: "Dortmund", href: "/search?q=dortmund", photo: u("photo-1782355341395-78f9a62428ef") },
    { title: "Ajax", href: "/search?q=ajax", photo: u("photo-1782471714754-4d0197e7570e") },
  ] as Tile[],
  style: [
    { title: "Real Madrid training", href: "/search?q=real%20madrid%20training", photo: u("photo-1770237711068-6aebf8e5d591") },
    { title: "adidas Originals", href: "/search?q=adidas%20originals", photo: u("photo-1574629810360-7efbbe195018") },
    { title: "Nike T90", href: "/search?q=nike%20t90", photo: u("photo-1431324155629-1a6deb1dec8d") },
    { title: "Barcelona training", href: "/search?q=barcelona%20training", photo: u("photo-1560272564-c83b66b1ad12") },
    { title: "Tracksuits", href: "/search?q=tracksuits", photo: u("photo-1517466787929-bc90951d0974") },
    { title: "Hoodies", href: "/search?q=hoodies", photo: u("photo-1602674809970-89073c530b0a") },
    { title: "Jackets", href: "/search?q=jackets", photo: u("photo-1606925797300-0b35e9d1794e") },
    { title: "Sweatshirts", href: "/search?q=sweatshirts", photo: u("photo-1517927033932-b3d18e61fb3a") },
    { title: "Pre-match shirts", href: "/search?q=pre-match%20shirts", photo: u("photo-1508087625439-de3978963553") },
    { title: "Chelsea training", href: "/search?q=chelsea%20training", photo: u("photo-1630552227424-81c9e52d7c83") },
  ] as Tile[],
  spain: [
    { title: "FC Barcelona", href: "/search?q=fc%20barcelona", photo: u("photo-1781152791898-945ca008c8ef") },
    { title: "Real Madrid", href: "/search?q=real%20madrid", photo: u("photo-1569531955323-33c6b2dca44b") },
    { title: "Atlético Madrid", href: "/search?q=atlético%20madrid", photo: u("photo-1782471693041-feb890827bc3") },
    { title: "Valencia", href: "/search?q=valencia", photo: u("photo-1785378010454-eb23a339f2b6") },
    { title: "Sevilla", href: "/search?q=sevilla", photo: u("photo-1705593973313-75de7bf95b56") },
    { title: "Real Betis", href: "/search?q=real%20betis", photo: u("photo-1665413811870-5b29a250f64a") },
    { title: "Athletic Club", href: "/search?q=athletic%20club", photo: u("photo-1784522415673-e03114ad1abc") },
    { title: "Real Sociedad", href: "/search?q=real%20sociedad", photo: u("photo-1784325650328-ec535b256325") },
    { title: "Villarreal", href: "/search?q=villarreal", photo: u("photo-1783335329013-a2b063f969e7") },
    { title: "Barcelona away", href: "/search?q=barcelona%20away", photo: u("photo-1559930198-26e8d7f0a4f7") },
    { title: "Real Madrid away", href: "/search?q=real%20madrid%20away", photo: u("photo-1781650104690-a5309d91a26b") },
    { title: "Spain", href: "/search?q=spain", photo: u("photo-1779449607117-7a587c3c7534") },
  ] as Tile[],
  women: [
    { title: "Women’s jerseys", href: "/c/jerseys?gender=Women", photo: u("photo-1494177310973-4841f7d5a882") },
    { title: "Women’s boots", href: "/c/boots?gender=Women", photo: u("photo-1626248801379-51a0748a5f96") },
    { title: "Women’s apparel", href: "/c/apparel?gender=Women", photo: u("photo-1786088987909-8fca31316c64") },
    { title: "Women’s socks", href: "/c/socks?gender=Women", photo: u("photo-1556816214-fda351e4a7fb") },
    { title: "Women’s balls", href: "/c/balls", photo: u("photo-1769348193442-6d3b1655266d") },
    { title: "Women’s kits", href: "/c/kits?gender=Women", photo: u("photo-1761258771974-d4b673e424ab") },
    { title: "Barcelona women", href: "/search?q=barcelona%20women", photo: u("photo-1761258772149-c0ba7e8db954") },
  ] as Tile[],
  nations: [
    { title: "Spain", href: "/search?q=spain", photo: u("photo-1777715329434-fe4379703852") },
    { title: "Argentina", href: "/search?q=argentina", photo: u("photo-1773850561705-dacec6d0b16b") },
    { title: "France", href: "/search?q=france", photo: u("photo-1556056504-5c7696c4c28d") },
    { title: "Brazil", href: "/search?q=brazil", photo: u("photo-1784212022990-c27bff622c88") },
    { title: "Germany", href: "/search?q=germany", photo: u("photo-1784310222826-f55fca231f0e") },
    { title: "Portugal", href: "/search?q=portugal", photo: u("photo-1772707715064-63ff704dfcf8") },
    { title: "Italy", href: "/search?q=italy", photo: u("photo-1778500386897-30149f22a39f") },
    { title: "England", href: "/search?q=england", photo: u("photo-1579952363873-27f3bade9f55") },
    { title: "Netherlands", href: "/search?q=netherlands", photo: u("photo-1782806007529-90a2ab4b98d9") },
    { title: "Belgium", href: "/search?q=belgium", photo: u("photo-1575361204480-aadea25e6e68") },
    { title: "Croatia", href: "/search?q=croatia", photo: u("photo-1764040561192-dc860c4ecf8a") },
    { title: "Mexico", href: "/search?q=mexico", photo: u("photo-1660926655155-8b1f8f9079f5") },
    { title: "USA", href: "/search?q=usa", photo: u("photo-1769356636430-e04718f78ee8") },
    { title: "Japan", href: "/search?q=japan", photo: u("photo-1587329310686-91414b8e3cb7") },
    { title: "Morocco", href: "/search?q=morocco", photo: u("photo-1766934824981-e42683c907bd") },
    { title: "Colombia", href: "/search?q=colombia", photo: u("photo-1486286701208-1d58e9338013") },
    { title: "Uruguay", href: "/search?q=uruguay", photo: u("photo-1761053275879-2805cd54353a") },
    { title: "Sweden", href: "/search?q=sweden", photo: u("photo-1570498839593-e565b39455fc") },
  ] as Tile[],
  balls: [
    { title: "Champions League ball", href: "/c/balls?brand=adidas", photo: u("photo-1551958219-acbc608c6377") },
    { title: "LaLiga ball", href: "/c/balls?brand=Puma", photo: u("photo-1614632537190-23e4146777db") },
  ] as Tile[],
  gloves: [
    { title: "Reusch gloves", href: "/c/goalkeeper-gloves?brand=Reusch", photo: u("photo-1782603983459-981fc2c76fc5") },
    { title: "adidas gloves", href: "/c/goalkeeper-gloves?brand=adidas", photo: u("photo-1766525094283-c212a3882082") },
  ] as Tile[],
  futsalAdidas: [
    { title: "adidas indoor", href: "/c/indoor-shoes?brand=adidas", photo: u("photo-1660926655800-3d11219f390d") },
    { title: "adidas Predator indoor", href: "/c/indoor-shoes?brand=adidas", photo: u("photo-1543351611-58f69d7c1781") },
  ] as Tile[],
  futsalNike: [
    { title: "Nike indoor", href: "/c/indoor-shoes?brand=Nike", photo: u("photo-1782007573770-e3643370bb0e") },
    { title: "Nike Mercurial indoor", href: "/c/indoor-shoes?brand=Nike", photo: u("photo-1552318965-6e6be7484ada") },
  ] as Tile[],
  turf: [
    { title: "Puma turf boots", href: "/c/boots?brand=Puma&traction=TF", photo: u("photo-1605135693932-f1d6fb1be3cc") },
    { title: "Nike multi-stud", href: "/c/multi-stud-boots?brand=Nike", photo: u("photo-1763727288483-ea361a563531") },
  ] as Tile[],
};

export type BannerKey = keyof typeof BANNERS;

const big = (p: string) => p.replace("w=900", "w=1800");
export const HERO: Slide[] = [
  { title: "Born to fly", text: "Boots built for speed from Nike, adidas, Puma and more.", cta: "Shop boots", href: "/c/boots", photo: big(PHOTO.whiteBoots) },
  { title: "Own the pitch", text: "The new season’s boots, ready for every surface.", cta: "Shop Nike", href: "/brand/nike", photo: big(PHOTO.cleatsNight) },
  { title: "Match day ready", text: "Club and national team jerseys, home, away and retro.", cta: "Shop jerseys", href: "/c/jerseys", photo: big(PHOTO.stadium) },
  { title: "Safe hands", text: "Goalkeeper gloves with the grip to hold on to everything.", cta: "Shop gloves", href: "/c/goalkeeper-gloves", photo: big(PHOTO.keeper) },
  { title: "Play for the crowd", text: "Balls, kits and gear for the biggest nights.", cta: "Shop balls", href: "/c/balls", photo: big(PHOTO.crowd) },
];

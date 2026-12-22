const PFX = "https://cdn.sanity.io/images/p9x9qtoy/production/";
// Full addresses and uploaded pictures (/img/…) are used as they are.
export const img = (p: string, w = 600) => (!p ? "" : p.startsWith("http") || p.startsWith("/") ? p : `${PFX}${p}?w=${w}&auto=format&q=80&fit=max`);

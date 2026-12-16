const PFX = "https://cdn.sanity.io/images/p9x9qtoy/production/";
export const img = (p: string, w = 600) => (!p ? "" : (p.startsWith("http") ? p : PFX + p) + `?w=${w}&auto=format&q=80&fit=max`);

export const SWATCH: Record<string, string> = {
  white: "#ffffff", black: "#0a0a0a", red: "#e5322d", blue: "#2563eb", green: "#16a34a", yellow: "#facc15",
  orange: "#f97316", pink: "#ec4899", purple: "#8b5cf6", grey: "#9ca3af", silver: "#cbd5e1", gold: "#c9a227",
  brown: "#92603a", navy: "#1e3a8a", beige: "#d9c7a3", multicolor: "linear-gradient(135deg,#e5322d,#facc15,#16a34a,#2563eb)",
};
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function href(base: string, params: Record<string, string | number | undefined>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || (k === "page" && Number(v) <= 1)) continue;
    u.set(k, String(v));
  }
  const s = u.toString();
  return s ? `${base}?${s}` : base;
}

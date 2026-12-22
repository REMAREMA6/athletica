const ERRORS: Record<string, string> = {
  save: "Not saved. The database did not answer. Try again.",
  link: "Not saved. Links must start with / or https://, and pictures and affiliate links with https://.",
  empty: "Not saved. Keep at least one item.",
  missing: "Not saved. A product needs a name, a brand and a category.",
  nopicture: "Not saved. A product needs at least one picture.",
  picture: "Not saved. Pictures must be JPG, PNG or WebP.",
  sure: "Nothing deleted. Tick the box to confirm first.",
  narrow: "Nothing changed. Search or pick a category or brand before changing all results.",
  none: "Nothing changed. Tick at least one product.",
  value: "Nothing changed. Fill in the new price, brand or category.",
};

export function Notice({ saved, error, count }: { saved?: string; error?: string; count?: string }) {
  if (error) return <p role="alert" className="text-sm text-red-400">{ERRORS[error] ?? "Not saved."}</p>;
  return saved ? <p role="status" className="text-sm text-lime">Saved{count ? ` ${count} products` : ""}. The store shows it within a minute.</p> : null;
}

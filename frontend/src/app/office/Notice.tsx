const ERRORS: Record<string, string> = {
  save: "Not saved. The database did not answer. Try again.",
  link: "Not saved. Links must start with / or https://, and pictures and affiliate links with https://.",
  empty: "Not saved. Keep at least one item.",
};

export function Notice({ saved, error }: { saved?: string; error?: string }) {
  if (error) return <p role="alert" className="text-sm text-red-400">{ERRORS[error] ?? "Not saved."}</p>;
  return saved ? <p role="status" className="text-sm text-lime">Saved. The store shows it within a minute.</p> : null;
}

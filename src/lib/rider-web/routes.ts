// Every page of rider web booking under /book. Records (a ride) are picked with ?id=, so this list
// is complete and unknown paths answer 404 in src/proxy.ts.
export const riderPaths = ["", "sign-in", "deliver", "trip", "activity", "account", "wallet", "safety", "support"] as const;
export const isRiderPath = (path: string) => (riderPaths as readonly string[]).includes(path);
export const riderHref = (path = "", query?: Record<string, string>) => {
  const base = `/book${path ? `/${path}` : ""}`;
  const q = query ? new URLSearchParams(query).toString() : "";
  return q ? `${base}?${q}` : base;
};

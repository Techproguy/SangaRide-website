// Pages of the live fleet portal under /fleet/portal. Records are picked with ?id=, so this list is
// complete and unknown paths answer 404 in src/proxy.ts.
export const fleetPaths = ["", "sign-in", "drivers", "vehicles", "assignments", "trips", "earnings", "settlement", "issues", "team", "reports", "settings", "settings/audit"] as const;
export const isFleetPath = (path: string) => (fleetPaths as readonly string[]).includes(path);
export const fleetHref = (path = "", query?: Record<string, string>) => {
  const base = `/fleet/portal${path ? `/${path}` : ""}`;
  const q = query ? new URLSearchParams(query).toString() : "";
  return q ? `${base}?${q}` : base;
};

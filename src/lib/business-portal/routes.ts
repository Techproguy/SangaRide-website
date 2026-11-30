// Every page of the Business portal under /business/portal. Records (a ride, a member) are picked
// with query parameters, so this list is complete and unknown paths answer 404 in src/proxy.ts.
export const businessPortalPaths = [
  "", "sign-in",
  "rides", "rides/book", "rides/scheduled",
  "approvals", "people", "policies",
  "money", "money/top-up", "money/statements",
  "reports", "support",
  "settings", "settings/verification", "settings/notifications", "settings/audit",
] as const;

export const isBusinessPortalPath = (path: string) => (businessPortalPaths as readonly string[]).includes(path);

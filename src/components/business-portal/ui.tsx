"use client";

// Business portal helpers on top of the shared app UI kit.
export * from "@/components/app-ui/ui";

export const portalHref = (path = "", query?: Record<string, string>) => {
  const base = `/business/portal${path ? `/${path}` : ""}`;
  const q = query ? new URLSearchParams(query).toString() : "";
  return q ? `${base}?${q}` : base;
};

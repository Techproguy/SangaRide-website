"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
export function MarketingChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const portal = ["/fleet/portal", "/business/portal"].some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return portal ? null : children;
}

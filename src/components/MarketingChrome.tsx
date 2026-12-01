"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
export function MarketingChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const portal = ["/fleet/portal", "/fleet/preview", "/business/portal", "/book", "/t", "/p", "/d", "/sos", "/r/receipts", "/track"].some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return portal ? null : children;
}

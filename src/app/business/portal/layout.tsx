import type { Metadata } from "next";
import { PortalProvider } from "@/components/business-portal/PortalProvider";
import { ToastHost } from "@/components/business-portal/ui";

export const metadata: Metadata = {
  title: { default: "Sanga for Business", template: "%s — Sanga for Business" },
  robots: { index: false, follow: false },
};

export default function BusinessPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalProvider>
      <ToastHost>{children}</ToastHost>
    </PortalProvider>
  );
}

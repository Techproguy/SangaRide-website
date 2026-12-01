import type { Metadata } from "next";
import { FleetProvider } from "@/components/fleet-live/FleetProvider";

export const metadata: Metadata = {
  title: { default: "Fleet portal", template: "%s — Sanga Ride fleet portal" },
  robots: { index: false, follow: false },
};

export default function FleetPortalLayout({ children }: { children: React.ReactNode }) {
  return <FleetProvider>{children}</FleetProvider>;
}

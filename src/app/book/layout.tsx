import type { Metadata } from "next";
import { RiderProvider } from "@/components/rider-web/RiderProvider";

export const metadata: Metadata = {
  title: { default: "Book a ride", template: "%s — Sanga Ride" },
  description: "Book rides and deliveries on the web with your Sanga Ride account.",
};

export default function RiderWebLayout({ children }: { children: React.ReactNode }) {
  return <RiderProvider>{children}</RiderProvider>;
}

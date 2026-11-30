import type { Metadata } from "next";
import { TrackEntry } from "@/components/secure-links/Pages";

export const metadata: Metadata = { title: "Track a trip or delivery", description: "Open a Sanga Ride trip or delivery tracking link someone shared with you." };

export default function Page() {
  return <TrackEntry />;
}

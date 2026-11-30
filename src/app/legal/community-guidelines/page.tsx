import type { Metadata } from "next";
import { SyncedLegalDocument } from "@/components/LegalDocument";
import record from "@/content/legal/community-guidelines.json";

export const metadata: Metadata = {
  title: "Community guidelines",
  description: "The Sanga Ride community guidelines, as shown in the Sanga Ride apps.",
};

export default function CommunityGuidelinesPage() {
  return <SyncedLegalDocument record={record} current="/legal/community-guidelines" />;
}

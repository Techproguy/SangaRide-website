import type { Metadata } from "next";
import { SyncedLegalDocument } from "@/components/LegalDocument";
import record from "@/content/legal/privacy.json";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "The Sanga Ride privacy policy, as shown in the Sanga Ride apps.",
};

export default function PrivacyPage() {
  return <SyncedLegalDocument record={record} current="/legal/privacy" />;
}

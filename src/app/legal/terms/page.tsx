import type { Metadata } from "next";
import { SyncedLegalDocument } from "@/components/LegalDocument";
import record from "@/content/legal/terms.json";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The Sanga Ride terms of service, as shown in the Sanga Ride apps.",
};

export default function TermsPage() {
  return <SyncedLegalDocument record={record} current="/legal/terms" />;
}

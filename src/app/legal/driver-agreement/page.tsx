import type { Metadata } from "next";
import { SyncedLegalDocument } from "@/components/LegalDocument";
import record from "@/content/legal/driver-agreement.json";

export const metadata: Metadata = {
  title: "Driver agreement",
  description: "The Sanga Ride driver agreement, as shown in the Sanga Ride apps.",
};

export default function DriverAgreementPage() {
  return <SyncedLegalDocument record={record} current="/legal/driver-agreement" />;
}

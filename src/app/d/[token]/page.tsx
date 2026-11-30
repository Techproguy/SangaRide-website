import type { Metadata } from "next";
import { Suspense } from "react";
import { DeliveryPage } from "@/components/secure-links/ActionPages";

export const metadata: Metadata = { title: "Your delivery", robots: { index: false, follow: false } };

// The token is read on the client (useParams), so nothing about the link is prerendered or cached.
export default function Page() {
  return <Suspense><DeliveryPage /></Suspense>;
}

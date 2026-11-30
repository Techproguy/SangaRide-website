import type { Metadata } from "next";
import { Suspense } from "react";
import { SosPage } from "@/components/secure-links/Pages";

export const metadata: Metadata = { title: "SOS alert", robots: { index: false, follow: false } };

// The token is read on the client (useParams), so nothing about the link is prerendered or cached.
export default function Page() {
  return <Suspense><SosPage /></Suspense>;
}

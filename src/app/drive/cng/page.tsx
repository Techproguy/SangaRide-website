import type { Metadata } from "next";
import { TextHero } from "@/components/ContentPage";
import { CngContent } from "@/components/drive/CngContent";
import { ngCommission } from "@/lib/fares";

const description = `Drive a car that runs on CNG? Once Sanga verifies it, Sanga's fee on your rides in Nigeria is ${ngCommission.cng}% instead of ${ngCommission.rides}%. Who qualifies, what you'll need and how to keep the rate.`;

export const metadata: Metadata = {
  title: "CNG programme for drivers",
  description,
  openGraph: { title: "CNG programme for drivers — Sanga Ride", description, type: "article" },
  twitter: { card: "summary", title: "CNG programme for drivers — Sanga Ride", description },
};

export default function DriveCngPage() {
  return (
    <main>
      <TextHero
        eyebrow="Drive · CNG programme"
        title={`Drive on CNG, pay ${ngCommission.cng}%.`}
        intro={`If your car runs on natural gas and we've verified it, Sanga's fee on your rides in Nigeria is ${ngCommission.cng}% instead of ${ngCommission.rides}%.`}
      />
      <CngContent />
    </main>
  );
}

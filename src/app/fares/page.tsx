import type { Metadata } from "next";
import { TextHero } from "@/components/ContentPage";
import { FaresContent } from "@/components/fares/FaresContent";

const description =
  "How Sanga Ride works out your price: base fare, distance and time, the price you see is the price you pay, every fee, delivery prices, receipts, refunds and what drivers pay Sanga.";

export const metadata: Metadata = {
  title: "How fares work",
  description,
  openGraph: { title: "How fares work — Sanga Ride", description, type: "article" },
  twitter: { card: "summary", title: "How fares work — Sanga Ride", description },
};

export default function FaresPage() {
  return (
    <main>
      <TextHero
        eyebrow="Fares"
        title="How fares work."
        intro="Every rate and fee we charge, in plain words. The price you see when you book is the price you pay."
      />
      <FaresContent />
    </main>
  );
}

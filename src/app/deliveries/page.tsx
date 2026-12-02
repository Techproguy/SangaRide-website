import { Ban, Camera, MapPinned, Package, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid, GetTheApp, PageHero, Section, Steps, primaryButton, secondaryButton } from "@/components/ContentPage";
import { delivery } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Deliveries",
  description: "Send documents and packages across the city with Sanga Ride. Choose Economy, Standard or Express, by car or by bike for small packages, and track the delivery in the app.",
};

export default function DeliveriesPage() {
  return (
    <main>
      <PageHero
        eyebrow="Deliveries"
        image="/images/phone-hand.webp"
        title={<>Send it across town. <span className="text-brand-400">Watch it arrive.</span></>}
        intro="Send documents and packages to anyone in the city. Choose how fast it needs to go, see the price first and follow it until it's handed over."
      >
        <Link href="#tiers" className={primaryButton}>Delivery options</Link>
        <Link href="#how" className={secondaryButton}>How it works</Link>
      </PageHero>

      <Section id="tiers" eyebrow="Options" title="Pick how it travels." intro={<>Each option shows its price and expected time in the app before you confirm. <Link href="/fares#deliveries" className="font-semibold text-brand-700 underline underline-offset-2">See delivery prices</Link></>}>
        <CardGrid columns={4} items={delivery.tiers.map((t) => ({ icon: Package, title: t.label, text: t.detail }))} />
      </Section>

      <Section id="what" tone="surface" eyebrow="What you can send" title="Documents or packages, small to large.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {delivery.sizes.map((s) => (
            <div key={s.label} className="rounded-2xl bg-white p-6 shadow-card">
              <p className="text-xl font-extrabold">{s.label}</p>
              <p className="mt-1 text-sm text-muted">{s.detail}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 flex max-w-2xl items-start gap-2 text-sm leading-relaxed text-muted">
          <Ban className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          {delivery.prohibited} For fragile items, add Fragile care. Small packages can also go by bike.
        </p>
      </Section>

      <Section id="how" title="How a delivery works.">
        <Steps
          items={[
            { title: "Add the details", text: "Pickup, drop-off, what you're sending and its size." },
            { title: "Add the recipient", text: "Their name and number, so the driver can reach them." },
            { title: "Choose an option", text: "Economy, Standard or Express, with the price shown first." },
            { title: "Track the handover", text: "Follow the driver on the map and see when the package is handed over." },
          ]}
        />
      </Section>

      <Section id="trust" tone="surface" eyebrow="Peace of mind" title="Checked at both ends.">
        <CardGrid
          items={[
            { icon: Camera, title: "Inspected and photographed", text: "The driver checks the package when they collect it and can photograph the handover, so there's a record." },
            { icon: MapPinned, title: "Live tracking", text: "See where your package is on the map until it's delivered." },
            { icon: UserRound, title: "Report a problem", text: "If something goes wrong, use Report an issue on the delivery in the app." },
          ]}
        />
      </Section>

      <GetTheApp title="Send a package from the app." />
    </main>
  );
}

import { Clock3, MapPin, Repeat2, Timer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid, GetTheApp, PageHero, Section, primaryButton, secondaryButton } from "@/components/ContentPage";
import { hourly, listNames } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Hourly rides",
  description: "Keep a Sanga Ride driver with you by the hour for errands, meetings and events. Book 2, 4, 6 or 8 hours, or your own length.",
};

export default function HourlyPage() {
  return (
    <main>
      <PageHero
        eyebrow="Hourly"
        image="/images/journey-hourly.webp"
        title={<>Your driver, <span className="text-brand-400">for as long as you need.</span></>}
        intro="Book a driver by the hour and make as many stops as the day needs. Choose a set block of time or your own length, and see the price before you confirm."
      >
        <Link href="#durations" className={primaryButton}>See durations</Link>
        <Link href="/ride" className={secondaryButton}>Compare ride options</Link>
      </PageHero>

      <Section id="durations" eyebrow="Durations" title="Pick a block of time." intro={`Or set your own length, from ${hourly.customRange}. Hourly is available with ${listNames(hourly.classes)}.`}>
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {hourly.presets.map((p) => (
            <li key={p.label} className="rounded-2xl border border-slate-200 p-6">
              <Clock3 className="h-6 w-6 text-brand-600" />
              <p className="mt-3 text-2xl font-extrabold">{p.label}</p>
              <p className="mt-1 text-sm text-muted">{p.detail}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="uses" tone="surface" eyebrow="Good for" title="Days with more than one stop.">
        <CardGrid
          items={[
            { icon: Repeat2, title: "Errands and shopping", text: "Your driver waits while you go in and out, so you're not booking ride after ride." },
            { icon: MapPin, title: "Meetings across town", text: "Move between appointments without watching for a new driver each time." },
            { icon: Timer, title: "Events and occasions", text: "Keep a car on hand for weddings, functions and nights out." },
          ]}
        />
      </Section>

      <GetTheApp title="Book an hourly ride in the app." />
    </main>
  );
}

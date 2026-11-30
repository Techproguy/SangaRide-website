import { CalendarDays, MapPinned, Route, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid, GetTheApp, PageHero, Section, Steps, primaryButton, secondaryButton } from "@/components/ContentPage";
import { cityNames, intercity, listNames } from "@/lib/platform";

const cities = listNames(cityNames("NG"));

export const metadata: Metadata = {
  title: "Intercity rides",
  description: `Travel between ${cities} with Sanga Ride. Book an intercity ride up to a week ahead in the app.`,
};

export default function IntercityPage() {
  return (
    <main>
      <PageHero
        eyebrow="Intercity"
        image="/images/journey-intercity.webp"
        title={<>City to city, <span className="text-brand-400">door to door.</span></>}
        intro={`Book a ride between ${cities}, picked up at your door and dropped where you're going. Plan it up to ${intercity.bookAheadDays} days ahead.`}
      >
        <Link href="#how" className={primaryButton}>How it works</Link>
        <Link href="/cities" className={secondaryButton}>Our cities</Link>
      </PageHero>

      <Section id="why" eyebrow="Why intercity" title="Long trips, planned properly.">
        <CardGrid
          columns={4}
          items={[
            { icon: MapPinned, title: "Between our cities", text: `Travel between ${cities}. The app shows the cities you can travel between.` },
            { icon: CalendarDays, title: "Book ahead", text: `Choose a departure time up to ${intercity.bookAheadDays} days in advance, so your driver is lined up.` },
            { icon: Route, title: "Door to door", text: "No bus park or ticket office. Your driver picks you up and drops you at your address." },
            { icon: ShieldCheck, title: "Same safety tools", text: "Check your driver, share your Trip PIN, share your trip and use SOS, just as on a city ride." },
          ]}
        />
      </Section>

      <Section id="how" tone="surface" title="How an intercity ride works.">
        <Steps
          items={[
            { title: "Choose Intercity", text: "Pick where you're leaving from and the city you're going to." },
            { title: "Pick a time", text: "Choose when you'd like to leave. The app shows the earliest time you can book." },
            { title: "See the price", text: "Compare ride options and confirm the price before you book." },
            { title: "Travel", text: "Your driver collects you at the agreed time. Track the trip and get your receipt in the app." },
          ]}
        />
      </Section>

      <GetTheApp title="Plan your intercity trip in the app." />
    </main>
  );
}

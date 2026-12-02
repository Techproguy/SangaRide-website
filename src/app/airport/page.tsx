import { CalendarClock, Clock3, Luggage, MapPin, PlaneLanding, PlaneTakeoff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid, GetTheApp, PageHero, Section, Steps, primaryButton, secondaryButton } from "@/components/ContentPage";
import { airports } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Airport rides",
  description: "Airport pickups and drop-offs with Sanga Ride at Lagos, Abuja and Ibadan airports. Book a ride to or from the terminal in the app.",
};

export default function AirportPage() {
  return (
    <main>
      <PageHero
        eyebrow="Airport"
        image="/images/journey-airport.webp"
        title={<>To the terminal. <span className="text-brand-400">Or home from it.</span></>}
        intro="Book a ride to catch your flight, or a pickup when you land. Choose your airport and terminal in the app and see the price before you confirm."
      >
        <Link href="#airports" className={primaryButton}>See airports</Link>
        <Link href="/ride" className={secondaryButton}>Compare ride options</Link>
      </PageHero>

      <Section id="how" eyebrow="Two ways to ride" title="Heading out or arriving.">
        <CardGrid
          columns={2}
          items={[
            { icon: PlaneTakeoff, title: "Take me to the airport", text: "Pick your airport and terminal as the drop-off. Book now, or schedule the ride ahead so you leave on time." },
            { icon: PlaneLanding, title: "Pick me up from the airport", text: "Choose the terminal you're landing at. Your driver meets you at the official arrivals pickup area, and the app shows you where." },
          ]}
        />
      </Section>

      <Section id="airports" tone="surface" eyebrow="Where" title="Airports in our launch cities." intro="More airports will follow as Sanga Ride opens in more cities. The app always shows the airports you can book.">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {airports.map((a) => (
            <li key={a.iata} className="rounded-2xl bg-white p-6 shadow-card">
              <p className="text-2xl font-extrabold text-brand-600">{a.iata}</p>
              <h3 className="mt-2 text-base font-bold">{a.name}</h3>
              <p className="mt-1 text-sm text-muted">{a.city}</p>
              <ul className="mt-4 space-y-1.5 text-sm">
                {a.terminals.map((t) => (
                  <li key={t} className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-brand-600" />{t}</li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted">Pickup point: arrivals hall exit</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="extras" eyebrow="Good to know" title="Made for travel days.">
        <CardGrid
          items={[
            { icon: CalendarClock, title: "Schedule ahead", text: "Book your airport ride in advance and change or cancel it from the app." },
            { icon: Clock3, title: "Free waiting after you land", text: "Add your flight number and your driver waits for free until 45 minutes after your flight lands, even if it's late." },
            { icon: Luggage, title: "Room for luggage", text: "Travelling heavy or as a group? Sanga XL has space for up to six people and their bags." },
          ]}
        />
      </Section>

      <Section id="steps" tone="surface" title="How an airport ride works.">
        <Steps
          items={[
            { title: "Choose the airport", text: "Pick it as your pickup or drop-off and select the terminal." },
            { title: "Pick a ride", text: "Compare ride options and see the price before you confirm. Airports in Nigeria don't charge an airport fee today." },
            { title: "Meet your driver", text: "Check your driver and vehicle, then share your Trip PIN." },
            { title: "Ride and pay", text: "Pay with your wallet or cash, and get a receipt in the app." },
          ]}
        />
      </Section>

      <GetTheApp title="Book your airport ride in the app." />
    </main>
  );
}

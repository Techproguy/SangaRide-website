import { ArrowRight, Plane } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GetTheApp, PageHero, Section, primaryButton } from "@/components/ContentPage";
import { airports, cities } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Cities",
  description: "Sanga Ride is launching in Lagos, Abuja and Ibadan in Nigeria, with cities in the United States to be announced.",
};

export default function CitiesPage() {
  return (
    <main>
      <PageHero
        eyebrow="Cities"
        image="/images/city-more.webp"
        title={<>Built for Nigeria <span className="text-brand-400">and the United States.</span></>}
        intro="Sanga Ride is launching in three Nigerian cities first. US cities will be announced as we open them. The app always shows what's available where you are."
      >
        <Link href="#nigeria" className={primaryButton}>See our cities</Link>
      </PageHero>

      <Section id="nigeria" eyebrow="Nigeria" title="Launching in three cities." intro="City rides, airport rides, hourly rides and deliveries in each, with intercity rides between them.">
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {cities.NG.map((city) => {
            const airport = airports.find((a) => a.iata === city.airport);
            return (
              <li key={city.name} className="overflow-hidden rounded-[2rem] bg-navy-950 text-white">
                <div className="relative h-56">
                  <Image src={city.image} alt={`${city.name}, Nigeria`} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-extrabold">{city.name}</h3>
                  <p className="mt-1 text-sm text-white/65">{city.state === city.name ? `${city.state} State` : city.state}</p>
                  {airport && (
                    <p className="mt-4 flex items-start gap-2 text-sm text-white/85">
                      <Plane className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                      {airport.name} ({airport.iata})
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="united-states" tone="surface" eyebrow="United States" title="Coming to the US.">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
          <div className="text-[0.95rem] leading-relaxed text-muted">
            <p>
              Sanga Ride is built to work in the United States from day one: prices in US dollars, distances in miles,
              US phone numbers, 911 for emergencies and payouts to US bank accounts.
            </p>
            <p className="mt-4">We&apos;ll name our first US cities when they open. Until then, nothing on this site means a US city is live.</p>
            <Link href="/drive" className="mt-6 inline-flex items-center gap-2 font-semibold text-brand-700 hover:underline">
              Interested in driving in the US? <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="relative h-64 overflow-hidden rounded-[2rem] lg:h-80">
            <Image src="/images/map-us.webp" alt="Map of the United States" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </Section>

      <GetTheApp title="See what's available near you." text="Open the app to see the rides, deliveries and airports available where you are." />
    </main>
  );
}

"use client";

import { ArrowRight, Clock3 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  fareReview,
  fuelPulse,
  naira,
  ngCities,
  ngCommission,
  ngDelivery,
  ngFees,
  pricingOptions,
  rideClassNames,
  rideExample,
  ratesFrom,
  roundTo,
  usCities,
  type PriceCard,
} from "@/lib/fares";
import { listNames } from "@/lib/platform";
import { MarketToggle, useMarket } from "../Market";

export function FaresContent() {
  const { market } = useMarket();
  return (
    <div className="container-page pb-20">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-slate-100 pb-6">
        <MarketToggle label="Show fares for" />
        <p className="text-xs leading-relaxed text-muted">
          {market === "NG" ? `Lagos, Abuja and Ibadan. Rates from ${ratesFrom}; we update this page whenever rates change.` : `${listNames(usCities)}: not live yet.`}
        </p>
      </div>
      {market === "NG" ? <Nigeria /> : <UnitedStates />}
    </div>
  );
}

/* ——— Building blocks ——— */

export function FareSection({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-b border-slate-100 py-10 last:border-b-0 sm:py-12">
      <h2 id={`${id}-title`} className="text-[1.6rem] leading-tight font-extrabold tracking-[-0.02em] sm:text-[1.9rem]">
        {title}
      </h2>
      {intro && <p className="mt-3 max-w-2xl text-[0.95rem] leading-relaxed text-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="max-w-3xl space-y-3 text-[0.95rem] leading-relaxed [&_li+li]:mt-2 [&_strong]:font-bold [&_ul]:list-disc [&_ul]:space-y-0 [&_ul]:pl-5">{children}</div>;
}

/** Accessible table: visible caption, column headers with scope, first cell of each row as a row header. */
export function DataTable({ caption, head, rows, note, numeric = true }: { caption: string; head: string[]; rows: ReactNode[][]; note?: ReactNode; numeric?: boolean }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className={`w-full border-collapse text-left text-[0.8rem] sm:text-[0.85rem] ${numeric ? "" : "max-sm:block"}`}>
          <caption className={`px-4 pt-4 pb-2 text-left text-[0.95rem] font-bold ${numeric ? "" : "max-sm:block"}`}>{caption}</caption>
          {/* Text-heavy tables stack each row on phones; the column names move into the cells. */}
          <thead className={numeric ? "" : "max-sm:sr-only"}>
            <tr className="border-b border-slate-200 text-[0.72rem] tracking-wide text-muted uppercase">
              {head.map((h, i) => (
                <th key={h} scope="col" className={`px-2 py-2 font-semibold whitespace-nowrap first:pl-4 last:pr-4 sm:px-4 ${numeric && i > 0 ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={numeric ? "" : "max-sm:block"}>
            {rows.map(([first, ...rest], r) => (
              <tr key={r} className={`border-b border-slate-100 align-top last:border-b-0 ${numeric ? "" : "max-sm:block max-sm:px-4 max-sm:py-3"}`}>
                <th scope="row" className={`py-2.5 pr-2 pl-4 font-semibold sm:px-4 ${numeric ? "" : "max-sm:block max-sm:p-0"}`}>
                  {first}
                </th>
                {rest.map((cell, i) => (
                  <td key={i} className={`px-2 py-2.5 last:pr-4 sm:px-4 ${numeric ? "text-right whitespace-nowrap tabular-nums" : "leading-relaxed text-muted max-sm:block max-sm:p-0 max-sm:pt-1.5"}`}>
                    {!numeric && <span className="block text-[0.68rem] font-semibold tracking-wide uppercase sm:hidden">{head[i + 1]}</span>}
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note && <p className="border-t border-slate-100 px-4 py-3 text-[0.78rem] leading-relaxed text-muted">{note}</p>}
    </div>
  );
}

export function Callout({ children }: { children: ReactNode }) {
  return <div className="max-w-3xl rounded-2xl bg-brand-50 p-5 text-[0.92rem] leading-relaxed">{children}</div>;
}

const cardCells = (c: PriceCard) => [naira(c.base), naira(c.perKm), naira(c.perMinute), naira(c.minimum)];

const sections = [
  ["price", "How your price is worked out"],
  ["fuel-pulse", "Fuel Pulse"],
  ["options", "Ways to pay for a ride"],
  ["price-cards", "Price cards"],
  ["fees", "Other fees"],
  ["deliveries", "Deliveries"],
  ["receipt", "Your receipt"],
  ["something-wrong", "Something wrong with your fare?"],
  ["drivers", "For drivers"],
] as const;

/* ——— Nigeria ——— */

function Nigeria() {
  const f = ngFees;
  const d = ngDelivery;
  const c = ngCommission;
  return (
    <>
      <nav aria-label="On this page" className="border-b border-slate-100 py-6">
        <p className="text-xs font-bold tracking-wide text-muted uppercase">On this page</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {sections.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="inline-flex min-h-11 items-center rounded-full border border-slate-200 px-4 text-[0.82rem] font-semibold transition hover:border-brand-400 hover:bg-brand-50">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <FareSection id="price" title="How your price is worked out">
        <Prose>
          <p>
            Every ride price has three parts: a <strong>base fare</strong>, a rate for each <strong>kilometre</strong> of the
            planned route, and a rate for each <strong>minute</strong> it&apos;s expected to take in traffic. If that comes to
            less than the minimum fare for your ride option, you pay the minimum. Prices are rounded to the nearest{" "}
            {naira(roundTo)}.
          </p>
          <p>
            For example, a Sanga Go ride in Lagos from {rideExample.from} to {rideExample.to}, about {rideExample.km} km and{" "}
            {rideExample.minutes} minutes, costs about {naira(rideExample.total)}.
          </p>
        </Prose>
        <div className="mt-6">
          <Callout>
            <p className="font-bold">The price you see when you book is the price you pay.</p>
            <p className="mt-2">It only changes if:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>you add a stop or change your destination. The app shows the new price and you confirm it first;</li>
              <li>your driver waits for you past the free minutes (see <a href="#fees" className="font-semibold text-brand-700 underline underline-offset-2">Other fees</a>);</li>
              <li>the trip crosses a toll that wasn&apos;t on the planned route.</li>
            </ul>
            <p className="mt-3">If your driver takes a longer route, it never costs you more.</p>
          </Callout>
        </div>
      </FareSection>

      <FareSection id="fuel-pulse" title="Fuel Pulse">
        <Prose>
          <p>
            Fuel is the biggest cost for drivers, so our per-kilometre rates follow pump prices a little. Our rates are set
            for petrol at {naira(fuelPulse.referencePrice)} a litre. When pump prices in a city move by{" "}
            {fuelPulse.triggerPercent}% or more and stay there for a week, the per-km rate there moves too, up or down.
          </p>
          <p>
            The change is small. If fuel in Lagos went from {naira(fuelPulse.example.from)} to {naira(fuelPulse.example.to)} a
            litre, a Sanga Go ride would cost about ₦{fuelPulse.example.goPerKmChange.toFixed(2)} more per kilometre. We
            announce every change in the app the day before it starts.
          </p>
          <p>
            <strong>There is no surge pricing in Nigeria.</strong> Your price doesn&apos;t go up because it&apos;s raining,
            it&apos;s rush hour or lots of people are booking.
          </p>
        </Prose>
      </FareSection>

      <FareSection id="options" title="Ways to pay for a ride" intro="When you book, you can choose how you want to pay for your ride.">
        <ul className="grid gap-4 sm:grid-cols-2">
          <OptionCard title="Standard">The price worked out from the price card. Most riders choose this.</OptionCard>
          <OptionCard title="Fair Fare">
            Offer your own price, from {pricingOptions.fairFare.minPercent}% to {pricingOptions.fairFare.maxPercent}% of the
            standard price, but never below the minimum fare. A driver can accept it or counter once. Once you both agree,
            the price is locked. A driver may never ask you for more money in person.
          </OptionCard>
          <OptionCard title={`Boost: +${naira(pricingOptions.boost)}`}>
            Pay {naira(pricingOptions.boost)} more to make your request more attractive to drivers. All of it goes to your
            driver.
          </OptionCard>
          <OptionCard title={`Priority: +${naira(pricingOptions.priority)}`}>
            Pay {naira(pricingOptions.priority)} more and your request goes to drivers first. All of it goes to your driver.
          </OptionCard>
        </ul>
        <p className="mt-5 max-w-3xl text-[0.92rem] leading-relaxed text-muted">
          <strong className="text-ink">Sanga Assist</strong> costs the same as Sanga Go, and is booked at the standard price
          only. Bikes carry small packages only; we don&apos;t offer passenger rides on bikes.
        </p>
      </FareSection>

      <FareSection id="price-cards" title="Price cards" intro="The rates for each city and ride option. Sanga Assist uses the Sanga Go rates.">
        <div className="grid gap-5 lg:grid-cols-3">
          {ngCities.map((city) => (
            <DataTable
              key={city.id}
              caption={city.name}
              head={["Ride", "Base", "Per km", "Per min", "Minimum"]}
              rows={[
                ...(["go", "plus", "xl", "lux"] as const).map((k) => [rideClassNames[k].replace("Sanga ", ""), ...cardCells(city.cards[k])]),
                ["Assist", ...cardCells(city.cards.go)],
              ]}
              note={city.luxAirportMinimum ? `Lux to or from ${city.name} airport: minimum ${naira(city.luxAirportMinimum)}.` : undefined}
            />
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">Rates from {ratesFrom}; we update this page whenever rates change.</p>
      </FareSection>

      <FareSection id="fees" title="Other fees" intro="Fees only appear when they apply, and each one is its own line on your receipt.">
        <DataTable
          caption="Other fees in Nigeria"
          numeric={false}
          head={["Fee", "What you pay", "Good to know"]}
          rows={[
            [
              "Cancellation",
              <>Go {naira(f.cancellation.go)} · Plus, XL and Assist {naira(f.cancellation.plus)} · Lux {naira(f.cancellation.lux)}</>,
              <>
                Free before a driver accepts, and free if any of these is true: you cancel within {f.freeCancelSeconds / 60} minutes of
                the driver accepting; the driver&apos;s arrival time grows by more than {f.driverLateMinutes} minutes; after{" "}
                {f.notMovingAfterMinutes} minutes the driver has moved less than {f.notMovingMetres} m closer; or the driver cancelled
                or we reassigned your ride. The app tells you before you confirm. The fee goes to the driver.
              </>,
            ],
            [
              "No-show",
              <>The cancellation fee for your ride option, plus any waiting time so far</>,
              <>
                Your driver must be within {f.arrivedRadiusMetres} m of your pickup and wait {f.noShowWaitMinutes.standard} minutes (
                {f.noShowWaitMinutes.scheduled} for scheduled rides) before they can mark a no-show. Assist drivers wait{" "}
                {f.noShowWaitMinutes.assistBoarding} minutes, plus any extra time you asked for. At the airport, if you add your
                flight number, waiting is free until {f.airportFreeWaitAfterLandingMinutes} minutes after your flight lands.
              </>,
            ],
            [
              "Waiting",
              <>
                Go {naira(f.waitingPerMinute.go)} · Plus and XL {naira(f.waitingPerMinute.plus)} · Lux {naira(f.waitingPerMinute.lux)} a
                minute
              </>,
              <>
                The first {f.freeWaitingMinutes} minutes after your driver arrives are free. After that you pay per minute, for{" "}
                {f.maxPaidWaitingMinutes} minutes at most. Assist riders never pay for waiting.
              </>,
            ],
            ["Extra stops", <>{naira(f.perStop)} per stop, plus the extra distance and time</>, <>You see and confirm the new price before the stop is added.</>],
            ["Tolls", <>What the toll gate charges</>, <>Tolls on the planned route are in your price. A toll that wasn&apos;t on the route is added at the end. It all goes to the driver, who paid it.</>],
            ["Airport fees", <>None today</>, <>Only if an airport starts charging ride-hailing cars. We&apos;d pass it on at cost and show it before you book.</>],
            [
              "Cleaning",
              <>Up to {naira(f.cleaningMax)}</>,
              <>
                Only if a car needs cleaning after your trip. The driver must send photos within {f.cleaningClaimHours} hours, and
                Sanga staff review them before you&apos;re charged. It goes to the driver.
              </>,
            ],
            [
              "Tips",
              <>Your choice, up to {naira(f.tipMax)}</>,
              <>Optional. You can tip up to {f.tipDays} days after the trip. 100% goes to your driver.</>,
            ],
          ]}
          note={<>The Lagos State levy of {naira(f.lagosLevy)} per trip is paid by Sanga and is never added to your fare.</>}
        />
      </FareSection>

      <FareSection id="deliveries" title="Deliveries">
        <Prose>
          <p>
            A car delivery costs {naira(d.car.base)}, plus {naira(d.car.perKmFirst30)} per km for the first {d.car.bandKm} km
            and {naira(d.car.perKmAfter30)} per km after that. This is multiplied by the package size and how fast it needs
            to arrive. The minimum is {naira(d.car.minimum)}, and prices are rounded to the nearest {naira(roundTo)}. Fragile
            care adds {naira(d.fragileCare)}.
          </p>
        </Prose>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <DataTable caption="Package size" head={["Size", "Weight", "Price ×"]} rows={d.sizes.map((s) => [s.label, s.detail, `× ${s.multiplier.toFixed(1)}`])} />
          <DataTable caption="Speed" head={["Speed", "Arrives", "Price ×"]} rows={d.speeds.map((s) => [s.label, s.detail, `× ${s.multiplier.toFixed(2).replace(/0$/, "")}`])} />
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <DataTable
            caption="Bike delivery (small packages only)"
            head={["City", "Base", "Per km", "Per min", "Minimum"]}
            rows={d.bike.map((b) => [b.city, ...cardCells(b.card)])}
            note="Bikes are always sent straight away, so there's no speed choice. In Abuja, bikes can't pick up or drop off in the city centre."
          />
          <DataTable caption="Example prices" head={["Delivery", "Price"]} rows={d.examples.map((e) => [e.label, naira(e.price)])} />
        </div>
        <p className="mt-5 max-w-3xl text-[0.92rem] leading-relaxed text-muted">
          <strong className="text-ink">If a package can&apos;t be delivered</strong> and has to come back, bringing it back
          costs {d.returnPercent}% of the delivery fee (not counting fragile care). The app shows this before you book.
        </p>
      </FareSection>

      <FareSection id="receipt" title="Your receipt">
        <Prose>
          <p>Every trip, delivery and charged cancellation gets a receipt with:</p>
          <ul>
            <li>a receipt number, the date and time;</li>
            <li>your pickup, any stops and drop-off, a map of the route, the distance and the time;</li>
            <li>your ride option and your driver&apos;s first name and plate;</li>
            <li>every line of the price, such as base fare, distance, time, waiting, stops, Boost, tolls, discounts and tips;</li>
            <li>the total, how you paid, and any refunds.</li>
          </ul>
          <p>
            We email it to you if you&apos;ve added and verified an email address (you can turn this off in the app), and
            you can download it as a PDF from the trip.
          </p>
        </Prose>
      </FareSection>

      <FareSection id="something-wrong" title="Something wrong with your fare?">
        <Prose>
          <p>
            Open the trip in Rides and tap <strong>Review fare or fees</strong>. You can do this for {fareReview.days} days
            after the trip. Choose what went wrong and add a note if you like.
          </p>
          <ul>
            <li>
              <strong>Refunded straight away:</strong> a cancellation or no-show fee that shouldn&apos;t have applied, being
              charged twice, or being charged after paying cash.
            </li>
            <li>
              <strong>Everything else</strong> goes to our team, who reply within {fareReview.replyHours} hours.
            </li>
            <li>
              <strong>If a driver asked you for more money,</strong> choose that reason. Don&apos;t pay more than the app
              shows. We also treat it as a safety report.
            </li>
          </ul>
          <p>
            Refunds go to your Sanga wallet instantly, or back to your card in {fareReview.cardRefundWorkingDays} working days
            if you paid by card. Refunds for cash trips go to your wallet. Every refund is listed on your receipt.
          </p>
        </Prose>
        <Link href="/help/articles/charged-incorrectly" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-700 hover:underline">
          Read the help article <ArrowRight className="h-4 w-4" />
        </Link>
      </FareSection>

      <FareSection id="drivers" title="For drivers" intro="Sanga's fee is a share of the fare. Everything else you earn on a trip is yours.">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <DataTable
            caption="Sanga's fee in Nigeria"
            head={["Trip", "Sanga's fee"]}
            rows={[
              ["Go, Plus, XL and Lux rides", `${c.rides}%`],
              ["Rides in a CNG car verified by Sanga", `${c.cng}%`],
              ["Assist rides, in the launch year", `${c.assistLaunchYear}%`],
              ["Deliveries, by car or bike", `${c.deliveries}%`],
            ]}
          />
          <Prose>
            <p>
              <strong>No fee on</strong> Boost, Priority, tips, tolls, airport fees, cancellation and no-show fees, or cleaning
              fees.
            </p>
            <p>
              For example, on a {naira(c.example.fare)} trip with a {naira(c.example.boost)} Boost, Sanga&apos;s fee is{" "}
              {naira(c.example.fee)} ({c.rides}% of {naira(c.example.fare)}) and you keep {naira(c.example.driverKeeps)}.
            </p>
            <p>
              If you drive for a fleet, the fleet&apos;s share is agreed between you and the fleet and comes out of what&apos;s
              left after Sanga&apos;s fee. Tips and tolls never go to the fleet.
            </p>
            <p>
              The driver app shows the full breakdown on every trip. We give at least {c.noticeDays} days&apos; notice before
              raising any fee.
            </p>
            <p>
              <Link href="/drive/cng" className="font-semibold text-brand-700 underline underline-offset-2">
                About the CNG programme
              </Link>
              : who qualifies for the {c.cng}% fee and how verification works.
            </p>
          </Prose>
        </div>
      </FareSection>
    </>
  );
}

function OptionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="rounded-2xl bg-surface p-5">
      <h3 className="text-base font-bold">{title}</h3>
      <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">{children}</p>
    </li>
  );
}

/* ——— United States ——— */

function UnitedStates() {
  return (
    <>
      <section aria-labelledby="us-coming-title" className="py-10 sm:py-12">
        <div className="flex max-w-3xl gap-4 rounded-2xl bg-brand-50 p-6 sm:p-8">
          <Clock3 className="mt-1 h-6 w-6 shrink-0 text-brand-600" aria-hidden="true" />
          <div>
            <h2 id="us-coming-title" className="text-[1.4rem] leading-tight font-extrabold tracking-[-0.02em]">
              Coming to {listNames(usCities)}.
            </h2>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">
              Our rates will be published here before launch, as Texas and Arizona require.
            </p>
          </div>
        </div>
      </section>
      <FareSection id="us-rules" title="How fares will work in the United States">
        <Prose>
          <ul>
            <li>Your price is worked out from a base fare, distance in miles and time.</li>
            <li>You see the all-in price, including the booking fee, before you book. That&apos;s the price you pay, unless you add a stop or change your destination, wait past the free minutes, or cross a toll that wasn&apos;t on the route.</li>
            <li>You pay by card.</li>
            <li>Airport fees are passed on at cost and shown before you book.</li>
            <li>Busy-time pricing is capped, and switched off during emergencies.</li>
            <li>Tips are optional and 100% go to your driver.</li>
            <li>Refunds go back to your card.</li>
          </ul>
        </Prose>
      </FareSection>
    </>
  );
}

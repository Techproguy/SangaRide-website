"use client";

import { ArrowRight, ChevronDown, Clock3 } from "lucide-react";
import Link from "next/link";
import { Callout, DataTable, FareSection, Prose } from "@/components/fares/FaresContent";
import { feeAt, naira, ngCng, ngCommission } from "@/lib/fares";
import { listNames, brand } from "@/lib/platform";
import { MarketToggle, useMarket } from "../Market";

// Facts on this page come from the approved CNG programme (board #383 §2, §3, §7) and the driver-app
// flow (#386 item 8). The app flow isn't shipped yet, so the steps are written as "coming soon".

const standard = ngCommission.rides;
const cng = ngCommission.cng;

const sections = [
  ["what", "What it is"],
  ["who", "Who qualifies"],
  ["need", "What you'll need"],
  ["verification", "How verification works"],
  ["keeping", "Keeping your rate"],
  ["example", "Example"],
  ["questions", "Questions"],
] as const;

export function CngContent() {
  const { market } = useMarket();
  return (
    <div className="container-page pb-20">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-slate-100 pb-6">
        <MarketToggle label="Show the programme for" />
        <p className="text-xs leading-relaxed text-muted">{market === "NG" ? "Rides in Nigeria." : "Not available in the United States."}</p>
      </div>
      {market === "NG" ? <Nigeria /> : <NotInUs />}
    </div>
  );
}

function NotInUs() {
  return (
    <section aria-labelledby="cng-us-title" className="py-10 sm:py-12">
      <div className="flex max-w-3xl gap-4 rounded-2xl bg-brand-50 p-6 sm:p-8">
        <Clock3 className="mt-1 h-6 w-6 shrink-0 text-brand-600" aria-hidden="true" />
        <div>
          <h2 id="cng-us-title" className="text-[1.4rem] leading-tight font-extrabold tracking-[-0.02em]">
            The CNG programme is for drivers in Nigeria.
          </h2>
          <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">
            Switch to Nigeria above to read about it, or see{" "}
            <Link href="/fares#drivers" className="font-semibold text-brand-700 underline underline-offset-2">
              how fares and fees work
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

function Nigeria() {
  const fare = ngCng.exampleFare;
  const feeStandard = feeAt(fare, standard);
  const feeCng = feeAt(fare, cng);
  const [first, second] = ngCng.fuelTypes;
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

      <FareSection id="what" title="What it is">
        <Prose>
          <p>
            If your car runs on CNG (natural gas) and Sanga has verified it, Sanga&apos;s fee on your rides is{" "}
            <strong>{cng}% instead of {standard}%</strong>. It applies to Go, Plus, XL and Lux rides in Nigeria.
          </p>
          <p>
            Deliveries stay at {ngCommission.deliveries}%, and Assist rides stay at {ngCommission.assistLaunchYear}% in the
            launch year. As on every trip, there&apos;s no fee on Boost, Priority, tips, tolls, airport fees, cancellation and
            no-show fees, or cleaning fees.
          </p>
        </Prose>
      </FareSection>

      <FareSection id="who" title="Who qualifies">
        <Prose>
          <ul>
            <li>You drive in Nigeria.</li>
            <li>
              Your car&apos;s fuel type is <strong>{first}</strong> or <strong>{second}</strong>. Most conversions in
              Nigeria are dual-fuel, and they qualify.
            </li>
            <li>The car&apos;s CNG cylinder test is still valid.</li>
            <li>Your own car or a fleet car. For fleet cars, the fleet sends the documents.</li>
          </ul>
        </Prose>
      </FareSection>

      <FareSection id="need" title="What you'll need">
        <Prose>
          <ul>
            <li>The <strong>conversion certificate</strong> from the centre that converted your car, as a photo or PDF.</li>
            <li>A <strong>photo under the bonnet</strong> showing the CNG kit.</li>
            <li>A <strong>photo of the cylinder</strong> with its label visible.</li>
            <li>The conversion centre&apos;s name and the certificate number.</li>
            <li>The date your cylinder test expires, from the cylinder&apos;s test label or the certificate.</li>
          </ul>
        </Prose>
      </FareSection>

      <FareSection id="verification" title="How verification works">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <p className="inline-flex rounded-xl bg-brand-50 px-3 py-1 text-[0.78rem] font-semibold text-brand-700">
              Coming soon to the driver app ({brand.driverApp})
            </p>
            <h3 className="mt-4 text-base font-bold">What you&apos;ll do</h3>
            <ol className="mt-4 space-y-3 text-[0.92rem] leading-relaxed">
              {[
                <>In your vehicle details, set the fuel type to {first} or {second}.</>,
                <>Tap <strong>Get verified</strong> on the CNG card.</>,
                <>Add your certificate and the two photos, and fill in the centre&apos;s name, certificate number and cylinder test expiry date.</>,
                <>Send it. The app shows that we&apos;re checking your documents.</>,
                <>Once you&apos;re verified, your trip breakdown shows &ldquo;Sanga fee ({cng}%, CNG)&rdquo;.</>,
              ].map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
                  <span className="pt-0.5 text-muted">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <Prose>
            <h3 className="text-base font-bold">What we check</h3>
            <p>
              Sanga staff review every submission, usually within {ngCng.verifyHours} hours. They check that:
            </p>
            <ul>
              <li>the documents and photos are readable;</li>
              <li>the certificate is from an accredited conversion centre;</li>
              <li>the documents match your car;</li>
              <li>the cylinder test hasn&apos;t expired.</li>
            </ul>
            <p>
              If we can&apos;t verify your car, the app tells you why and you can try again. Once you&apos;re verified, the{" "}
              {cng}% fee applies from the next trip you accept.
            </p>
          </Prose>
        </div>
      </FareSection>

      <FareSection id="keeping" title="Keeping your rate">
        <Prose>
          <p>
            CNG cylinders must be re-tested regularly. We&apos;ll remind you {listNames(ngCng.reminderDays.map((d) => `${d} day${d === 1 ? "" : "s"}`))}
            before your cylinder test expires. Upload the new certificate before then to keep {cng}%.
          </p>
          <p>Your fee goes back to {standard}% from your next accepted trip if:</p>
          <ul>
            <li>your cylinder test expires (upload the new certificate to get {cng}% back);</li>
            <li>you change your car&apos;s fuel type away from CNG;</li>
            <li>Sanga removes your verification, for example if your car is found running on petrol only.</li>
          </ul>
        </Prose>
      </FareSection>

      <FareSection id="example" title="Example" intro={`A ${naira(fare)} ride fare, before any Boost or tip.`}>
        <div className="max-w-xl">
          <DataTable
            caption="Sanga's fee on the same trip"
            head={["Car", "Sanga's fee"]}
            rows={[
              [`Standard (${standard}%)`, naira(feeStandard)],
              [`Verified CNG (${cng}%)`, naira(feeCng)],
            ]}
            note={<>You keep {naira(feeStandard - feeCng)} more on this trip. Boost, tips and tolls are still all yours.</>}
          />
        </div>
      </FareSection>

      <FareSection id="questions" title="Questions">
        <ul className="max-w-3xl divide-y divide-slate-100 border-y border-slate-100">
          {faqs(first, second).map(({ q, a }) => (
            <li key={q}>
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[0.95rem] font-bold [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-muted transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="max-w-2xl pb-5 text-[0.9rem] leading-relaxed text-muted">{a}</p>
              </details>
            </li>
          ))}
        </ul>
        <div className="mt-8">
          <Callout>
            <p>
              Want the full picture of what drivers pay?{" "}
              <Link href="/fares#drivers" className="inline-flex items-center gap-1 font-semibold text-brand-700 underline underline-offset-2">
                See Sanga&apos;s fees for drivers <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </p>
          </Callout>
        </div>
      </FareSection>
    </>
  );
}

const faqs = (first: string, second: string) => [
  {
    q: "Does the lower fee apply to deliveries?",
    a: `No. It's for rides only. Deliveries stay at ${ngCommission.deliveries}%, whatever fuel your car uses.`,
  },
  {
    q: "My car was converted but can still run on petrol. Does it count?",
    a: `Yes. Choose ${second} as the fuel type. ${first} cars qualify too. If we find the car running on petrol only, we can remove the verification.`,
  },
  {
    q: `When does the ${ngCommission.cng}% start?`,
    a: `From the next trip you accept after we verify your car. A trip you'd already accepted keeps the rate it had when you accepted it.`,
  },
  {
    q: "I drive a fleet car. Can I get the lower fee?",
    a: "Yes, fleet cars qualify. The fleet sends the CNG documents for its cars. Your fleet's share is still worked out from what's left after Sanga's fee.",
  },
];

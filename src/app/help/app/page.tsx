import type { Metadata } from "next";
import { HelpTextPage } from "@/components/help/HelpPages";
import { StoreBadges } from "@/components/StoreBadges";
import { brand } from "@/lib/platform";

export const metadata: Metadata = {
  title: "App support",
  description: "Get the Sanga Ride apps, sign in and keep them working well.",
};

export default function HelpAppPage() {
  return (
    <HelpTextPage crumb="App support" title="App support" intro="Getting the apps, signing in and keeping them working well.">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold">{brand.riderApp}</h2>
          <p className="mt-2 text-sm text-muted">For riders: rides, deliveries, airport and intercity trips.</p>
          <StoreBadges className="mt-5" />
        </section>
        <section className="rounded-2xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold">{brand.driverApp}</h2>
          <p className="mt-2 text-sm text-muted">For drivers: applying, going online, earnings and withdrawals.</p>
          <StoreBadges app="driver" className="mt-5" />
        </section>
      </div>
      <article className="prose-sanga mt-12">
        <h2>Signing in</h2>
        <p>Both apps sign in with your phone number and a one-time code sent by SMS. If the code doesn&apos;t arrive, check the number and wait for the resend timer before asking for a new one.</p>
        <h2>Location and notifications</h2>
        <p>The apps use your location to find pickups and show your trip on the map. Drivers are asked to allow location while online so riders can see them arrive. You can change these permissions in your phone&apos;s settings.</p>
        <h2>Something not working?</h2>
        <p>Make sure you have the latest version from the App Store or Google Play, and a working internet connection. If the problem continues, contact support from the app.</p>
      </article>
    </HelpTextPage>
  );
}

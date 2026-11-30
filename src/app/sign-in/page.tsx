import { Briefcase, CarFront, Smartphone, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TextHero } from "@/components/ContentPage";
import { StoreBadges } from "@/components/StoreBadges";
import { brand } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to book rides on the web, to Sanga for Business, or get the rider and driver apps.",
};

// Riders can book on the web (/book) or in the app; drivers use the driver app. All sign in with a phone number and a one-time code.
export default function SignInPage() {
  return (
    <main>
      <TextHero eyebrow="Sign in" title="Where would you like to sign in?" intro="Everyone signs in with a phone number and a one-time code. Riders can book here on the web or in the app." />
      <div className="container-page grid grid-cols-1 gap-4 pb-20 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 p-6">
          <Smartphone className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-lg font-bold">Riders</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">Book rides and deliveries and see your trips on the web, or in the {brand.riderApp} app.</p>
          <Link href="/book/sign-in" className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-600 px-6 text-sm font-semibold text-white transition hover:bg-brand-700">Book on the web</Link>
          <StoreBadges className="mt-4" />
        </div>
        <div className="rounded-2xl border border-slate-200 p-6">
          <CarFront className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-lg font-bold">Drivers</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">Sign in to {brand.driverApp} to go online, see earnings and manage your account.</p>
          <StoreBadges app="driver" className="mt-5" />
        </div>
        <div className="rounded-2xl border border-slate-200 p-6">
          <Briefcase className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-lg font-bold">Businesses</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">Manage your team, approvals, company wallet and business rides in Sanga for Business.</p>
          <Link href="/business/portal" className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-600 px-6 text-sm font-semibold text-white transition hover:bg-brand-700">
            Sanga for Business
          </Link>
        </div>
        <div className="rounded-2xl border border-slate-200 p-6">
          <Truck className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-lg font-bold">Fleet partners</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">The fleet portal opens to approved fleet partners. Until then you can explore a preview on sample data.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/fleet/contact" className="inline-flex h-11 items-center rounded-full bg-brand-600 px-6 text-sm font-semibold text-white transition hover:bg-brand-700">Become a partner</Link>
            <Link href="/fleet/portal/login" className="inline-flex h-11 items-center rounded-full border border-slate-200 px-5 text-sm font-semibold transition hover:border-ink">Preview (demo)</Link>
          </div>
        </div>
      </div>
    </main>
  );
}

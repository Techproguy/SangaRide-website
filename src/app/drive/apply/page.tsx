import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MarketNote } from "@/components/MarketNote";
import { StoreBadges } from "@/components/StoreBadges";
import { brand, driverSignUpSteps } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Apply to drive",
  description: `Apply to drive with Sanga Ride in the ${brand.driverApp} app.`,
};

// The application (sign-in, documents, verification) lives in the driver app, so this page sends
// people to the store listings and says what the app will ask for.
export default function DriveApplyPage() {
  return (
    <main className="bg-gradient-to-b from-surface to-white">
      <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
        <div className="w-full max-w-xl">
          <h1 className="heading-lg">Apply in the driver app.</h1>
          <p className="mx-auto mt-4 max-w-md text-[0.95rem] leading-relaxed text-muted">
            Download {brand.driverApp}, sign in with your phone number and follow the steps. You&apos;ll see your
            application status in the app.
          </p>
          <Suspense>
            <MarketNote />
          </Suspense>
          <StoreBadges app="driver" className="mt-8 justify-center" />
          <ol className="mx-auto mt-10 max-w-md space-y-3 text-left text-sm">
            {driverSignUpSteps.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
                <span className="pt-1 text-muted">{step}</span>
              </li>
            ))}
          </ol>
          <Link href="/drive#requirements" className="mt-10 inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 px-6 text-sm font-semibold transition hover:border-ink">
            <ArrowLeft className="h-4 w-4" /> Check requirements
          </Link>
        </div>
      </div>
    </main>
  );
}

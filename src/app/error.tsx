"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="bg-gradient-to-b from-surface to-white">
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <h1 className="heading-lg">Something went wrong on this page.</h1>
        <p className="mt-4 max-w-md text-[0.95rem] text-muted">Try again. If it keeps happening, the Help Center can point you in the right direction.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="inline-flex h-11 items-center rounded-full bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700">Try again</button>
          <Link href="/help" className="inline-flex h-11 items-center rounded-full border border-slate-200 px-6 text-sm font-semibold hover:border-ink">Help Center</Link>
        </div>
      </div>
    </main>
  );
}

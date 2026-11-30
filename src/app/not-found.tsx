import Link from "next/link";

export default function NotFound() {
  return (
    <main className="bg-gradient-to-b from-surface to-white">
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <p className="eyebrow text-brand-600">404</p>
        <h1 className="heading-lg mt-3">We can&apos;t find that page.</h1>
        <p className="mt-4 max-w-md text-[0.95rem] text-muted">The link may be old, or the page may have moved.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex h-11 items-center rounded-full bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700">Go home</Link>
          <Link href="/help" className="inline-flex h-11 items-center rounded-full border border-slate-200 px-6 text-sm font-semibold hover:border-ink">Help Center</Link>
        </div>
      </div>
    </main>
  );
}

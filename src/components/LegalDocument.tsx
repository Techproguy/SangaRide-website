import Link from "next/link";
import type { ReactNode } from "react";
import { TextHero } from "./ContentPage";

export const legalDocs = [
  { href: "/legal/terms", label: "Terms of service" },
  { href: "/legal/privacy", label: "Privacy policy" },
  { href: "/legal/website-privacy", label: "Website & Business privacy" },
  { href: "/legal/cookies", label: "Cookies policy" },
  { href: "/legal/driver-agreement", label: "Driver agreement" },
  { href: "/legal/community-guidelines", label: "Community guidelines" },
];

/** Shared shell for the legal pages: title band, the document, and links to the other documents. */
export function LegalDocument({ title, updated, current, children }: { title: string; updated: string; current: string; children: ReactNode }) {
  return (
    <main>
      <TextHero eyebrow="Legal" title={title} meta={`Last updated ${updated}`} />
      <div className="container-page grid grid-cols-1 gap-10 pb-20 lg:grid-cols-[1fr_220px]">
        <article className="prose-sanga">{children}</article>
        <nav aria-label="Legal documents" className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-bold tracking-wide text-muted uppercase">Legal</p>
          <ul className="mt-3 space-y-1">
            {legalDocs.map((d) => (
              <li key={d.href}>
                <Link
                  href={d.href}
                  aria-current={d.href === current ? "page" : undefined}
                  className={`flex min-h-11 items-center rounded-lg px-3 text-sm transition ${d.href === current ? "bg-brand-50 font-semibold text-brand-700" : "text-muted hover:bg-surface hover:text-ink"}`}
                >
                  {d.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}

/** A document copied from the API by scripts/sync-legal.mjs. Its HTML is our own, checked for active content when synced. */
export function SyncedLegalDocument({ record, current }: { record: { title: string; updated: string; html: string }; current: string }) {
  const title = record.title.replace(/^Sanga Ride /, "").replace(/^./, (c) => c.toUpperCase());
  return (
    <LegalDocument title={title} updated={record.updated} current={current}>
      {current === "/legal/privacy" && (
        <p className="rounded-xl bg-surface p-4 text-sm">Using the website or Sanga for Business? Also read the <Link href="/legal/website-privacy">website and Sanga for Business privacy notice</Link>.</p>
      )}
      <div dangerouslySetInnerHTML={{ __html: record.html }} />
    </LegalDocument>
  );
}

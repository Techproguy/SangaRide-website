import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { StoreBadges } from "./StoreBadges";

/** Dark photo hero shared by the service, city and company pages, in the About page's style. */
export function PageHero({
  eyebrow,
  title,
  intro,
  image,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: ReactNode;
  image?: string;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby="page-title" className="relative isolate overflow-hidden bg-navy-950">
      {image && <Image src={image} alt="" fill preload sizes="100vw" className="-z-10 object-cover object-[65%_center] lg:object-center" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/95 via-navy-950/70 to-navy-950/10" />
      <div className="container-page py-16 sm:py-20 lg:min-h-[460px] lg:py-24">
        <div className="max-w-xl text-white">
          <p className="eyebrow text-white/80">{eyebrow}</p>
          <h1 id="page-title" className="heading-xl mt-4">{title}</h1>
          <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-white/85 sm:text-lg">{intro}</p>
          {children && <div className="action-pair mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
      </div>
    </section>
  );
}

/** Plain heading band for text-led pages (legal, help, accessibility). */
export function TextHero({ eyebrow, title, intro, meta }: { eyebrow: string; title: string; intro?: ReactNode; meta?: ReactNode }) {
  return (
    <section aria-labelledby="page-title" className="bg-gradient-to-b from-surface to-white">
      <div className="container-page py-14 sm:py-16 lg:py-20">
        <p className="eyebrow text-brand-600">{eyebrow}</p>
        <h1 id="page-title" className="heading-lg mt-3 max-w-3xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed text-muted sm:text-lg">{intro}</p>}
        {meta && <p className="mt-4 text-xs font-semibold text-muted">{meta}</p>}
      </div>
    </section>
  );
}

export function Section({ id, eyebrow, title, intro, children, tone = "white" }: { id?: string; eyebrow?: string; title: string; intro?: ReactNode; children: ReactNode; tone?: "white" | "surface" }) {
  const headingId = `${id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-title`;
  return (
    <section id={id} aria-labelledby={headingId} className={`scroll-mt-24 py-12 sm:py-16 ${tone === "surface" ? "bg-surface" : ""}`}>
      <div className="container-page">
        <div className="max-w-2xl">
          {eyebrow && <p className="eyebrow text-brand-600">{eyebrow}</p>}
          <h2 id={headingId} className="heading-lg mt-2">{title}</h2>
          {intro && <p className="mt-4 text-[0.95rem] leading-relaxed text-muted">{intro}</p>}
        </div>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

export type Card = { title: string; text: ReactNode; icon?: typeof ArrowRight; href?: string; meta?: string };

export function CardGrid({ items, columns = 3 }: { items: Card[]; columns?: 2 | 3 | 4 }) {
  const cols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[columns];
  return (
    <ul className={`grid grid-cols-1 gap-4 ${cols}`}>
      {items.map(({ title, text, icon: Icon, href, meta }) => {
        const body = (
          <>
            {Icon && (
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </span>
            )}
            {meta && <p className="mt-4 text-[0.7rem] font-bold tracking-wide text-brand-600 uppercase">{meta}</p>}
            <h3 className={`${Icon || meta ? "mt-3" : ""} text-base font-bold`}>{title}</h3>
            <div className="mt-2 text-sm leading-relaxed text-muted">{text}</div>
            {href && (
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                Learn more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            )}
          </>
        );
        return (
          <li key={title}>
            {href ? (
              <Link href={href} className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-brand-400 hover:shadow-card">
                {body}
              </Link>
            ) : (
              <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Numbered how-it-works list. */
export function Steps({ items }: { items: { title: string; text: ReactNode }[] }) {
  return (
    <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, i) => (
        <li key={item.title} className="rounded-2xl bg-surface p-6">
          <span className="text-sm font-extrabold text-brand-600">0{i + 1}</span>
          <h3 className="mt-2 text-base font-bold">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{item.text}</p>
        </li>
      ))}
    </ol>
  );
}

export const primaryButton =
  "inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-ink transition hover:bg-brand-50";
export const secondaryButton =
  "inline-flex h-12 items-center gap-2 rounded-full border border-white/40 px-7 text-sm font-semibold text-white transition hover:bg-white/10";
export const brandButton =
  "inline-flex h-11 items-center gap-2 rounded-full bg-brand-600 px-6 text-sm font-semibold text-white transition hover:bg-brand-700";
export const outlineButton =
  "inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 px-6 text-sm font-semibold transition hover:border-ink";

/** Closing band that sends people to the app, where booking actually happens. */
export function GetTheApp({ title = "Book it in the Sanga Ride app.", text = "Prices, availability and your driver's details are shown in the app before you confirm.", app = "rider", children }: { title?: string; text?: string; app?: "rider" | "driver"; children?: ReactNode }) {
  return (
    <section className="py-12 sm:py-16">
      <div className="container-page">
        <div className="flex flex-col gap-6 rounded-[2rem] bg-navy-950 px-7 py-10 text-white sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-14">
          <div className="max-w-lg">
            <h2 className="heading-lg">{title}</h2>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-white/75">{text}</p>
          </div>
          <div className="flex flex-col gap-3">
            {children ?? <StoreBadges app={app} tone="light" />}
          </div>
        </div>
      </div>
    </section>
  );
}

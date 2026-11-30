import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { TextHero } from "@/components/ContentPage";
import { articlePath, helpAreaPath, helpAreas, helpArticles, type HelpArea, type HelpArticle } from "@/lib/help";

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="container-page pt-6">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-muted">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
            {item.href ? <Link href={item.href} className="hover:text-ink hover:underline">{item.label}</Link> : <span aria-current="page" className="font-semibold text-ink">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function ArticleList({ articles }: { articles: HelpArticle[] }) {
  return (
    <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
      {articles.map((a) => (
        <li key={a.slug}>
          <Link href={articlePath(a.slug)} className="group flex items-center gap-4 px-5 py-5 transition hover:bg-surface">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{a.title}</span>
              <span className="mt-1 block text-sm text-muted">{a.summary}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 transition group-hover:translate-x-1" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HelpAreaPage({ area }: { area: HelpArea }) {
  const info = helpAreas.find((a) => a.id === area)!;
  return (
    <main>
      <Breadcrumbs items={[{ label: "Help Center", href: "/help" }, { label: info.title }]} />
      <TextHero eyebrow="Help Center" title={info.title} intro={info.text} />
      <div className="container-page pb-16">
        <ArticleList articles={helpArticles.filter((a) => a.area === area)} />
        <OtherAreas current={area} />
      </div>
    </main>
  );
}

export function OtherAreas({ current }: { current?: HelpArea }) {
  return (
    <div className="mt-12">
      <h2 className="text-lg font-bold">Other help topics</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {helpAreas.filter((a) => a.id !== current).map((a) => (
          <li key={a.id}>
            <Link href={helpAreaPath(a.id)} className="inline-flex min-h-11 items-center rounded-full border border-slate-200 px-4 text-sm font-semibold transition hover:border-brand-400">{a.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HelpTextPage({ crumb, title, intro, children }: { crumb: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <main>
      <Breadcrumbs items={[{ label: "Help Center", href: "/help" }, { label: crumb }]} />
      <TextHero eyebrow="Help Center" title={title} intro={intro} />
      <div className="container-page pb-20">
        {children}
        <OtherAreas />
      </div>
    </main>
  );
}

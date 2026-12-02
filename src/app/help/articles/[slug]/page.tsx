import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, OtherAreas } from "@/components/help/HelpPages";
import { helpAreaPath, helpAreas, helpArticles, helpContactPath } from "@/lib/help";

// Unknown slugs are answered with a 404 by src/proxy.ts before rendering.
export function generateStaticParams() {
  return helpArticles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = helpArticles.find((a) => a.slug === slug);
  return article ? { title: article.title, description: article.summary } : {};
}

export default async function HelpArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = helpArticles.find((a) => a.slug === slug);
  if (!article) notFound();
  const area = helpAreas.find((a) => a.id === article.area)!;
  return (
    <main>
      <Breadcrumbs items={[{ label: "Help Center", href: "/help" }, { label: area.title, href: helpAreaPath(area.id) }, { label: article.title }]} />
      <div className="container-page py-10 sm:py-14">
        <p className="eyebrow text-brand-600">{area.title}</p>
        <h1 className="heading-lg mt-3 max-w-3xl">{article.title}</h1>
        <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed text-muted sm:text-lg">{article.summary}</p>
        <article className="prose-sanga mt-10">
          {article.body.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.text?.map((t) => <p key={t}>{t}</p>)}
              {section.steps && <ol>{section.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
              {section.link && <p><Link href={section.link.href}>{section.link.label}</Link></p>}
            </section>
          ))}
          <h2>Still need help?</h2>
          <p>
            <Link href={helpContactPath}>Contact support</Link> — our team is available 24/7.
          </p>
        </article>
        <OtherAreas />
      </div>
    </main>
  );
}

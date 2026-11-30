import type { Metadata } from "next";
import Link from "next/link";
import { ArticleList, HelpTextPage } from "@/components/help/HelpPages";
import { helpAreaPath, helpAreas, helpArticles } from "@/lib/help";

export const metadata: Metadata = {
  title: "Help articles",
  description: "All Sanga Ride help articles for riders, drivers, businesses and fleet partners.",
};

export default function HelpArticlesPage() {
  return (
    <HelpTextPage crumb="Articles" title="All help articles">
      <div className="space-y-12">
        {helpAreas.map((area) => (
          <section key={area.id} aria-labelledby={`${area.id}-title`}>
            <h2 id={`${area.id}-title`} className="text-xl font-extrabold">
              <Link href={helpAreaPath(area.id)} className="hover:underline">{area.title}</Link>
            </h2>
            <div className="mt-4"><ArticleList articles={helpArticles.filter((a) => a.area === area.id)} /></div>
          </section>
        ))}
      </div>
    </HelpTextPage>
  );
}

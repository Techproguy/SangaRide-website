import type { MetadataRoute } from "next";

const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://sanga-ride-website.vercel.app").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    // The fleet portal is a preview on sample data; keep it out of search results.
    rules: { userAgent: "*", allow: "/", disallow: ["/fleet/portal", "/fleet/preview", "/business/portal", "/book/", "/t/", "/p/", "/d/", "/sos/", "/r/"] },
    sitemap: `${base}/sitemap.xml`,
  };
}

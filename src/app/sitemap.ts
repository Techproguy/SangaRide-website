import type { MetadataRoute } from "next";
import { helpAreas, helpArticles } from "@/lib/help";

// Set NEXT_PUBLIC_SITE_URL to the production domain when it's connected.
const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://sanga-ride-website.vercel.app").replace(/\/$/, "");

const pages = [
  "", "/ride", "/airport", "/intercity", "/hourly", "/deliveries", "/cities", "/drive", "/drive/apply", "/drive/cng",
  "/business", "/fleet", "/safety", "/fares", "/about", "/contact", "/accessibility", "/sign-in",
  "/track", "/help", "/help/articles", "/help/contact", "/help/requests", "/help/app",
  "/legal/terms", "/legal/privacy", "/legal/website-privacy", "/legal/cookies", "/legal/driver-agreement", "/legal/community-guidelines",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...pages,
    ...helpAreas.map((a) => `/help/${a.id}`),
    ...helpArticles.map((a) => `/help/articles/${a.slug}`),
  ].map((path) => ({ url: `${base}${path}` }));
}

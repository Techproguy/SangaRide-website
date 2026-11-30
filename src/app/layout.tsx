import type { Metadata } from "next";
import { Suspense } from "react";
import { Caveat, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { MarketingChrome } from "@/components/MarketingChrome";
import { MarketProvider } from "@/components/Market";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Decorative script used for one line on /about: don't preload it on every page.
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["500", "600"],
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Sanga Ride — Wherever life takes you, move with Sanga", template: "%s — Sanga Ride" },
  description:
    "Book rides across your city, to the airport and between cities, and send packages, with Sanga Ride, launching in Lagos, Abuja and Ibadan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${caveat.variable}`}>
      <body>
        <a href="#content" className="sr-only z-[100] rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
        <MarketProvider>
          <Suspense><MarketingChrome><SiteHeader /></MarketingChrome></Suspense>
          <div id="content" tabIndex={-1} className="outline-none">{children}</div>
          <Suspense><MarketingChrome><SiteFooter /></MarketingChrome></Suspense>
        </MarketProvider>
      </body>
    </html>
  );
}

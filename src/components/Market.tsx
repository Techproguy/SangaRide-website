"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { countries, type CountryCode } from "@/lib/content";

/**
 * The market the site explains (currency, requirements, examples). One choice for the whole site:
 * the header, footer and page toggles all read and write it, and it is remembered on this device.
 * It sets content context only — it is not proof that a service or application is open there.
 */
const MarketContext = createContext<{ market: CountryCode; setMarket: (m: CountryCode) => void }>({
  market: "NG",
  setMarket: () => {},
});

const storageKey = "sanga-ride-market";

const isMarket = (value: unknown): value is CountryCode => typeof value === "string" && value in countries;

export function MarketProvider({ children }: { children: ReactNode }) {
  const [market, setMarketState] = useState<CountryCode>("NG");

  // A `?market=` hand-off wins, then the remembered choice. Storage can be unavailable
  // (private windows, blocked site data), so every access is guarded and NG stays the default.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("market");
    let remembered: string | null = null;
    try {
      remembered = window.localStorage.getItem(storageKey);
    } catch {}
    const initial = isMarket(fromUrl) ? fromUrl : isMarket(remembered) ? remembered : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only state after hydration
    if (initial) setMarketState(initial);
  }, []);

  const setMarket = useCallback((next: CountryCode) => {
    setMarketState(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {}
  }, []);

  return <MarketContext value={{ market, setMarket }}>{children}</MarketContext>;
}

export function useMarket() {
  return useContext(MarketContext);
}

/** Segmented Nigeria / United States control. */
export function MarketToggle({ label = "Market", tone = "light" }: { label?: string; tone?: "light" | "dark" }) {
  const { market, setMarket } = useMarket();
  return (
    <div role="group" aria-label={label} className={`inline-flex rounded-full p-1 ${tone === "dark" ? "bg-white/10" : "bg-surface"}`}>
      {(Object.keys(countries) as CountryCode[]).map((code) => {
        const active = code === market;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            onClick={() => setMarket(code)}
            className={`min-h-11 rounded-full px-3.5 py-1.5 text-[0.78rem] font-semibold transition ${
              active
                ? "bg-brand-600 text-white"
                : tone === "dark"
                  ? "text-white/80 hover:text-white"
                  : "text-muted hover:text-ink"
            }`}
          >
            {countries[code].name}
          </button>
        );
      })}
    </div>
  );
}

/** Link that carries the selected market as `?market=` to an onboarding or enquiry route. */
export function MarketLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const { market } = useMarket();
  return (
    <Link href={`${href}?market=${market}`} className={className}>
      {children}
    </Link>
  );
}

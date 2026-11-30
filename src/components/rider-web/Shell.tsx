"use client";

import { CarFront, History, LifeBuoy, Package, ShieldCheck, UserRound, Wallet } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/icons";
import { riderHref } from "@/lib/rider-web/routes";
import { useRider } from "./RiderProvider";

const nav = [
  { path: "", label: "Ride", icon: CarFront },
  { path: "deliver", label: "Deliver", icon: Package },
  { path: "activity", label: "Activity", icon: History },
  { path: "wallet", label: "Wallet", icon: Wallet },
  { path: "safety", label: "Safety", icon: ShieldCheck },
  { path: "support", label: "Help", icon: LifeBuoy },
  { path: "account", label: "Account", icon: UserRound },
];

/** Rider web app frame: a slim top bar on desktop and a bottom tab bar on phones. */
export function Shell({ path, children }: { path: string; children: ReactNode }) {
  const { me, status, state } = useRider();
  const active = path === "trip" ? "" : path;
  const liveTrip = state?.activeTrip?.id ?? state?.activeRideRequest?.id ?? state?.tripNeedingPayment?.id ?? null;
  return (
    <div className="min-h-dvh bg-surface pb-20 lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" aria-label="Sanga Ride home"><Logo /></Link>
          {status === "ready" && (
            <nav aria-label="Rider" className="hidden items-center gap-1 lg:flex">
              {nav.map(({ path: p, label }) => (
                <Link key={p} href={riderHref(p)} aria-current={active === p ? "page" : undefined} className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${active === p ? "bg-brand-50 text-brand-700" : "text-muted hover:text-ink"}`}>{label}</Link>
              ))}
            </nav>
          )}
          <div className="ml-auto text-sm font-semibold text-muted">{me ? `Hi, ${me.firstName}` : null}</div>
        </div>
      </header>
      {liveTrip && path !== "trip" && (
        <Link href={riderHref("trip", { id: liveTrip })} className="block bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-700">
          You have a trip in progress. Return to it →
        </Link>
      )}
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      {status === "ready" && (
        <nav aria-label="Rider" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white lg:hidden">
          {nav.filter((n) => ["", "deliver", "activity", "wallet", "account"].includes(n.path)).map(({ path: p, label, icon: Icon }) => (
            <Link key={p} href={riderHref(p)} aria-current={active === p ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold ${active === p ? "text-brand-700" : "text-muted"}`}>
              <Icon className="h-5 w-5" />{label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

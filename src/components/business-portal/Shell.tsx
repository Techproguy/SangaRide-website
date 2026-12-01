"use client";

import { BarChart3, Building2, CarFront, CheckCircle2, LayoutDashboard, LifeBuoy, LogOut, Menu, ScrollText, Settings, Users, Wallet, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/icons";
import { can, canManage } from "@/lib/business-portal/api";
import { usePortal } from "./PortalProvider";
import { portalHref } from "./ui";

const nav = [
  { path: "", label: "Overview", icon: LayoutDashboard, admin: false },
  { path: "rides", label: "Rides", icon: CarFront, admin: false },
  { path: "approvals", label: "Approvals", icon: CheckCircle2, admin: true },
  { path: "people", label: "People", icon: Users, admin: true },
  { path: "policies", label: "Policies", icon: ScrollText, admin: true },
  { path: "money", label: "Money", icon: Wallet, admin: true },
  { path: "reports", label: "Reports", icon: BarChart3, admin: true },
  { path: "support", label: "Support", icon: LifeBuoy, admin: false },
  { path: "settings", label: "Settings", icon: Settings, admin: true },
];

export function Shell({ path, children }: { path: string; children: ReactNode }) {
  const { me, business, businesses, selectBusiness, signOut, market } = usePortal();
  const [open, setOpen] = useState(false);
  const admin = business ? canManage(business) : false;
  const section = path.split("/")[0];
  const items = nav.filter((n) => !n.admin || admin || (business && can(business, n.path as Parameters<typeof can>[1])));

  const sidebar = (
    <nav aria-label="Business portal" className="flex h-full flex-col gap-1 p-4">
      <Link href={portalHref()} className="mb-6 flex flex-col items-start gap-2 px-2 pt-2" onClick={() => setOpen(false)}>
        <Logo inverted />
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-white/80 uppercase">For Business</span>
      </Link>
      {items.map(({ path: p, label, icon: Icon }) => {
        const active = section === p;
        return (
          <Link
            key={p}
            href={portalHref(p)}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${active ? "bg-white text-navy-950" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
          >
            <Icon className="h-[18px] w-[18px]" /> {label}
          </Link>
        );
      })}
      <div className="mt-auto border-t border-white/10 pt-4">
        <p className="truncate px-3 text-sm font-semibold text-white">{me ? `${me.firstName} ${me.lastName}` : ""}</p>
        <p className="truncate px-3 text-xs text-white/55">{me?.phone}</p>
        <button type="button" onClick={() => void signOut()} className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white">
          <LogOut className="h-[18px] w-[18px]" /> Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-dvh bg-navy-950 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-navy-950">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"><X className="h-5 w-5" /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface lg:hidden"><Menu className="h-5 w-5" /></button>
          <Building2 className="hidden h-5 w-5 text-brand-600 sm:block" />
          {businesses.length > 1 ? (
            <select aria-label="Business" value={business?.id} onChange={(e) => selectBusiness(e.target.value)} className="h-10 max-w-[14rem] truncate rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold">
              {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          ) : (
            <p className="truncate text-sm font-bold">{business?.name}</p>
          )}
          <span className="ml-auto rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-muted">{market === "US" ? "United States · USD" : "Nigeria · NGN"}</span>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}

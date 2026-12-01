"use client";

import { AlertTriangle, BarChart3, CarFront, ClipboardList, LayoutDashboard, LogOut, Menu, Route, Scale, Settings, Truck, Users, UsersRound, Wallet, Wrench, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/icons";
import { approved, fleetCan, type FleetRole } from "@/lib/fleet-live/api";
import { fleetHref } from "@/lib/fleet-live/routes";
import { useFleetPortal } from "./FleetProvider";

type Area = "manage" | "money" | "team" | "settings" | "all";
const nav: { path: string; label: string; icon: typeof Users; area: Area }[] = [
  { path: "", label: "Overview", icon: LayoutDashboard, area: "all" },
  { path: "drivers", label: "Drivers", icon: UsersRound, area: "all" },
  { path: "vehicles", label: "Vehicles", icon: CarFront, area: "all" },
  { path: "assignments", label: "Assignments", icon: ClipboardList, area: "all" },
  { path: "trips", label: "Trips", icon: Route, area: "all" },
  { path: "earnings", label: "Earnings", icon: Wallet, area: "money" },
  { path: "settlement", label: "Settlement", icon: Scale, area: "money" },
  { path: "issues", label: "Issues", icon: Wrench, area: "all" },
  { path: "reports", label: "Reports", icon: BarChart3, area: "money" },
  { path: "team", label: "Team", icon: Users, area: "all" },
  { path: "settings", label: "Settings", icon: Settings, area: "all" },
];
const visible = (role: FleetRole, area: Area) => area === "all" || fleetCan(role, area);

const statusText: Record<string, string> = {
  submitted: "Your fleet is waiting for verification by Sanga. You can set things up, but inviting drivers and adding vehicles opens once it's approved.",
  more_info: "Sanga needs more information to verify your fleet. Check Settings for the note.",
  rejected: "Your fleet application wasn't approved. Check Settings for the reason.",
};

export function Shell({ path, children }: { path: string; children: ReactNode }) {
  const { me, fleet, fleets, select, signOut } = useFleetPortal();
  const [open, setOpen] = useState(false);
  const section = path.split("/")[0];
  const role = fleet?.role ?? "viewer";
  const sidebar = (
    <nav aria-label="Fleet portal" className="flex h-full flex-col gap-1 overflow-y-auto p-4">
      <Link href={fleetHref()} className="mb-6 flex flex-col items-start gap-2 px-2 pt-2" onClick={() => setOpen(false)}>
        <Logo inverted />
        <span className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-white/80 uppercase"><Truck className="h-3 w-3" />Fleet</span>
      </Link>
      {nav.filter((n) => visible(role, n.area)).map(({ path: p, label, icon: Icon }) => (
        <Link key={p} href={fleetHref(p)} onClick={() => setOpen(false)} aria-current={section === p ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${section === p ? "bg-white text-navy-950" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
          <Icon className="h-[18px] w-[18px]" /> {label}
        </Link>
      ))}
      <div className="mt-auto border-t border-white/10 pt-4">
        <p className="truncate px-3 text-sm font-semibold text-white">{me ? `${me.firstName} ${me.lastName}` : ""}</p>
        <p className="truncate px-3 text-xs text-white/55">{role.charAt(0).toUpperCase() + role.slice(1)}</p>
        <button type="button" onClick={() => void signOut()} className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"><LogOut className="h-[18px] w-[18px]" /> Sign out</button>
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
          {fleets.length > 1 ? (
            <select aria-label="Fleet" value={fleet?.id} onChange={(e) => select(e.target.value)} className="h-10 max-w-[14rem] truncate rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold">{fleets.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
          ) : <p className="truncate text-sm font-bold">{fleet?.name}</p>}
          <span className="ml-auto rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-muted">{fleet?.market === "US" ? "United States · USD" : "Nigeria · NGN"}</span>
        </header>
        {fleet && !approved(fleet) && statusText[fleet.verificationStatus] && (
          <div className={`flex items-start gap-2 px-4 py-3 text-sm sm:px-6 ${fleet.verificationStatus === "rejected" ? "bg-red-50 text-red-900" : "bg-amber-50 text-amber-950"}`}>
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><p>{statusText[fleet.verificationStatus]} <Link href={fleetHref("settings")} className="font-semibold underline">Settings</Link></p>
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}

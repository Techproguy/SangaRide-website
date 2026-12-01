"use client";

import { Truck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/icons";
import { SignInForm } from "@/components/app-ui/SignInForm";
import { Button, ErrorNote, Field, inputClass } from "@/components/app-ui/ui";
import { fleets } from "@/lib/fleet-live/api";
import { useFleetPortal } from "../FleetProvider";

function Frame({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-navy-950 to-navy-900 px-4 py-10">
      <div className="mb-8 flex items-center gap-2"><Logo inverted /><span className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-white/80 uppercase"><Truck className="h-3 w-3" />Fleet</span></div>
      <div className={`w-full ${wide ? "max-w-xl" : "max-w-md"} rounded-[1.75rem] bg-white p-6 shadow-panel sm:p-8`}>{children}</div>
      <p className="mt-6 max-w-md text-center text-xs text-white/60">The fleet portal uses the same phone number and account as the Sanga Ride apps. Drivers join your fleet from the driver app.</p>
    </main>
  );
}

export function SignIn() {
  const { refresh } = useFleetPortal();
  return <Frame><SignInForm title="Sign in to the fleet portal" onSignedIn={refresh} /></Frame>;
}

/** Signed in with no fleet: apply as a fleet partner (Sanga verifies it before drivers and vehicles can be added). */
export function Apply() {
  const { refresh, signOut, me, market } = useFleetPortal();
  const [f, setF] = useState({ name: "", legalName: "", registrationNumber: "", address: "", email: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Frame wide>
      <h1 className="text-2xl font-extrabold tracking-tight">Become a Sanga Ride fleet partner</h1>
      <p className="mt-1.5 text-sm text-muted">Hi {me?.firstName}. Tell us about your company. Sanga verifies every fleet before you can add vehicles and invite drivers.</p>
      <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError(null);
        try { await fleets.create({ name: f.name.trim(), legalName: f.legalName.trim(), registrationNumber: f.registrationNumber.trim(), address: f.address.trim(), market, email: f.email.trim() || undefined }); await refresh(); }
        catch (err) { setError((err as Error).message); setBusy(false); }
      }}>
        <Field label="Fleet name" hint="What drivers will see."><input required minLength={2} value={f.name} onChange={set("name")} className={inputClass} /></Field>
        <Field label="Registered company name"><input required value={f.legalName} onChange={set("legalName")} className={inputClass} /></Field>
        <Field label="CAC / RC number (or US registration)"><input required value={f.registrationNumber} onChange={set("registrationNumber")} className={inputClass} /></Field>
        <Field label="Company address"><input required value={f.address} onChange={set("address")} className={inputClass} /></Field>
        <div className="sm:col-span-2"><Field label="Business email (optional)" hint="Where Sanga can reach you about your application."><input type="email" value={f.email} onChange={set("email")} className={inputClass} /></Field></div>
        {error && <div className="sm:col-span-2"><ErrorNote error={error} /></div>}
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <Button type="submit" busy={busy} disabled={!f.name.trim() || !f.legalName.trim() || !f.registrationNumber.trim() || !f.address.trim()}>Apply</Button>
          <Button variant="ghost" onClick={() => void signOut()}>Sign out</Button>
        </div>
      </form>
    </Frame>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/icons";
import { SignInForm } from "@/components/app-ui/SignInForm";
import { groups } from "@/lib/business-portal/api";
import { brand, storeLinks } from "@/lib/platform";
import { usePortal } from "../PortalProvider";
import { Button, ErrorNote, Field, inputClass, portalHref } from "../ui";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-navy-950 to-navy-900 px-4 py-10">
      <div className="mb-8 flex items-center gap-2">
        <Logo inverted />
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-white/80 uppercase">Business</span>
      </div>
      <div className="w-full max-w-md rounded-[1.75rem] bg-white p-6 shadow-panel sm:p-8">{children}</div>
      <p className="mt-6 max-w-md text-center text-xs text-white/60">Sanga for Business uses the same phone number and account as the {brand.riderApp} app.</p>
    </main>
  );
}

export function SignIn() {
  const router = useRouter();
  const { refresh } = usePortal();
  return (
    <Frame>
      <SignInForm title="Sign in to Sanga for Business" onSignedIn={async () => { await refresh(); router.push(portalHref()); }} />
    </Frame>
  );
}

/** Signed in, but not part of any business yet: create one, or accept an invitation in the app. */
export function CreateBusiness() {
  const router = useRouter();
  const { refresh, invites, signOut, me } = usePortal();
  const [name, setName] = useState("");
  const [rcNumber, setRcNumber] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const businessInvites = invites.filter((i) => !i.kind || i.kind === "business");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await groups.create({ name: name.trim(), rcNumber: rcNumber.trim(), address: address.trim() });
      await refresh();
      router.push(portalHref());
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Frame>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Set up your business</h1>
          <p className="mt-1.5 text-sm text-muted">Hi {me?.firstName}. You&apos;re not part of a business on Sanga yet.</p>
        </div>
        {businessInvites.length > 0 && (
          <div className="rounded-2xl bg-brand-50 p-4 text-sm">
            <p className="font-semibold">You have {businessInvites.length === 1 ? "an invitation" : `${businessInvites.length} invitations`} waiting.</p>
            <p className="mt-1 text-muted">Accept it in the {brand.riderApp} app under Family and business, then come back here.</p>
          </div>
        )}
        <form onSubmit={submit} className="space-y-4">
          <Field label="Business name">
            <input required minLength={2} maxLength={150} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Registration number (optional)" hint="CAC/RC number in Nigeria, or EIN in the US.">
            <input value={rcNumber} onChange={(e) => setRcNumber(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Business address (optional)">
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} />
          </Field>
          {error && <ErrorNote error={error} />}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" busy={busy} disabled={name.trim().length < 2}>Create business</Button>
            <Button variant="ghost" onClick={() => void signOut()}>Sign out</Button>
          </div>
        </form>
        <p className="text-xs text-muted">
          You become the business admin. Prefer your phone? Get the app on{" "}
          {storeLinks.rider.android && <a href={storeLinks.rider.android} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">Google Play</a>}.
        </p>
      </div>
    </Frame>
  );
}

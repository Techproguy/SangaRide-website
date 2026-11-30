"use client";

import { useState } from "react";
import { webAuth } from "@/lib/web-session/client";
import { Button, ErrorNote, Field, inputClass } from "./ui";

type Market = "NG" | "US";

export function normalisePhone(raw: string, market: Market) {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  return market === "NG" ? `+234${digits.replace(/^0/, "")}` : `+1${digits.replace(/^1/, "")}`;
}

/** Phone + one-time code sign-in, the same account as the Sanga Ride apps. */
export function SignInForm({ title, subtitle, onSignedIn }: { title: string; subtitle?: string; onSignedIn: () => Promise<void> | void }) {
  const [market, setMarket] = useState<Market>("NG");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const full = normalisePhone(phone, market);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await webAuth.requestCode(full);
      setStep("code");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await webAuth.verify(full, code.trim());
      await onSignedIn();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return step === "phone" ? (
    <form onSubmit={sendCode} className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-sm text-muted">{subtitle ?? "We'll text you a one-time code."}</p>
      </div>
      <Field label="Phone number">
        <div className="flex gap-2">
          <select aria-label="Country" value={market} onChange={(e) => setMarket(e.target.value as Market)} className="h-11 w-28 shrink-0 rounded-xl border border-slate-200 bg-white px-2 text-sm outline-none focus:border-brand-500">
            <option value="NG">🇳🇬 +234</option>
            <option value="US">🇺🇸 +1</option>
          </select>
          <input inputMode="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={market === "NG" ? "803 123 4567" : "(555) 000-0000"} className={`${inputClass} min-w-0 flex-1`} />
        </div>
      </Field>
      {error && <ErrorNote error={error} />}
      <Button type="submit" busy={busy} disabled={phone.replace(/\D/g, "").length < 7}>Send code</Button>
    </form>
  ) : (
    <form onSubmit={verify} className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Enter your code</h1>
        <p className="mt-1.5 text-sm text-muted">Sent to {full}. <button type="button" onClick={() => { setStep("phone"); setCode(""); }} className="font-semibold text-brand-700 hover:underline">Change number</button></p>
      </div>
      <Field label="One-time code">
        <input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))} className={`${inputClass} text-lg tracking-[0.3em]`} />
      </Field>
      {error && <ErrorNote error={error} />}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" busy={busy} disabled={code.length < 4}>Sign in</Button>
        <Button variant="ghost" onClick={() => void sendCode()} disabled={busy}>Resend code</Button>
      </div>
    </form>
  );
}

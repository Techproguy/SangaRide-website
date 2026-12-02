"use client";

import { Ban } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PlacePicker, type Place } from "@/components/app-ui/PlacePicker";
import { normalisePhone } from "@/components/app-ui/SignInForm";
import { Button, ErrorNote, Field, Loading, Panel, inputClass, useLoad } from "@/components/app-ui/ui";
import { amountCurrency, money } from "@/lib/business-portal/format";
import { amount, rider, riderProxy } from "@/lib/rider-web/api";
import { riderHref } from "@/lib/rider-web/routes";
import { useRider } from "../RiderProvider";
import { Book } from "./Book";

const point = (p: Place) => ({ latitude: p.latitude, longitude: p.longitude, address: p.address, name: p.name });

export function Deliver() {
  const { status } = useRider();
  if (status !== "ready") return <Book />; // same sign-in gate as booking
  return <DeliveryForm />;
}

function DeliveryForm() {
  const router = useRouter();
  const { market } = useRider();
  const config = useLoad(() => rider.deliveryConfig(), []);
  const classes = useLoad(() => rider.classes(), []);
  const wallet = useLoad(() => rider.wallet().catch(() => null), []);
  const [pickup, setPickup] = useState<Place | null>(null);
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [type, setType] = useState("package");
  const [itemName, setItemName] = useState("");
  const [size, setSize] = useState("small");
  const [value, setValue] = useState("");
  const [recipient, setRecipient] = useState({ name: "", phone: "" });
  const [tier, setTier] = useState("standard");
  const [prices, setPrices] = useState<Record<string, { fare: number | null; quoteId?: string; eta?: string } | "error">>({});
  const [payWith, setPayWith] = useState<"wallet" | "cash">("cash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const declared = value ? Number(value) : undefined;
  const tiers = config.data?.tiers ?? [];
  // Whichever careful-handling option the API offers (Fragile care under the new pricing, Premium Care until then).
  const careTier = tiers.find((t) => /fragile|premium/i.test(t.value));
  const highValue = declared !== undefined && config.data?.highValueThreshold !== undefined && declared >= config.data.highValueThreshold;

  // A price for each tier for this route and package.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clear stale prices on change
    setPrices({});
    if (!pickup || !dropoff || !tiers.length) return;
    let live = true;
    for (const t of tiers) {
      rider.deliveryEstimate({ pickup: point(pickup), dropoff: point(dropoff), tier: t.value, packageSize: size, declaredValue: declared })
        .then((e) => {
          const q = (e.quote as Record<string, unknown> | undefined) ?? e;
          const fare = amount((q.fare ?? q.price ?? q.total ?? q.amount ?? q.estimatedFare ?? q.tierPrice) as number | undefined);
          const eta = q.etaMinMinutes && q.etaMaxMinutes ? `${q.etaMinMinutes}–${q.etaMaxMinutes} min` : undefined;
          if (live) setPrices((p) => ({ ...p, [t.value]: { fare, quoteId: (q.quoteId ?? e.quoteId) as string | undefined, eta } }));
        })
        .catch(() => live && setPrices((p) => ({ ...p, [t.value]: "error" })));
    }
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup, dropoff, size, declared, tiers.length]);

  const chosen = prices[tier] !== "error" ? (prices[tier] as { fare: number | null; quoteId?: string } | undefined) : undefined;
  const walletCovers = chosen?.fare !== null && chosen?.fare !== undefined && (wallet.data?.balance ?? 0) >= chosen.fare;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- default to wallet when it covers the price
  useEffect(() => { setPayWith(walletCovers ? "wallet" : "cash"); }, [walletCovers]);
  const ready = pickup && dropoff && itemName.trim() && recipient.name.trim().length >= 2 && recipient.phone.replace(/\D/g, "").length >= 7 && chosen?.fare !== null && chosen?.fare !== undefined;

  async function send() {
    if (!pickup || !dropoff) return;
    setBusy(true);
    setError(null);
    try {
      const rideClassId = (classes.data ?? []).find((c) => c.available)?.id;
      const ride = await rider.book({
        quoteId: chosen?.quoteId,
        rideClassId,
        kind: "delivery",
        tripType: "one_way",
        pickup: point(pickup),
        dropoff: point(dropoff),
        stops: [],
        pricingOption: "standard",
        bookedFor: "self",
        paymentMethod: payWith,
        package: { type, itemName: itemName.trim(), size, declaredValue: declared, tier, recipient: { name: recipient.name.trim(), phone: normalisePhone(recipient.phone, market) } },
      });
      router.push(riderHref("trip", { id: ride.id }));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  if (config.loading) return <Loading />;
  if (config.error) return <ErrorNote error={config.error} onRetry={config.reload} />;
  const c = config.data!;

  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">Send a package</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Panel title="Pickup and drop-off">
            <div className="space-y-4">
              <PlacePicker label="Pickup" value={pickup} onChange={setPickup} market={market} proxyBase={riderProxy} />
              <PlacePicker label="Drop-off" value={dropoff} onChange={setDropoff} market={market} proxyBase={riderProxy} />
            </div>
          </Panel>
          <Panel title="What you're sending">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type"><select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>{c.packageTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></Field>
              <Field label="What is it?"><input maxLength={120} value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g. Signed contract" className={inputClass} /></Field>
              <Field label="Size"><select value={size} onChange={(e) => setSize(e.target.value)} className={inputClass}>{c.sizes.map((s) => <option key={s.value} value={s.value}>{s.label} · {s.subtitle}</option>)}</select></Field>
              <Field label={`Value (${amountCurrency}, optional)`} hint="Helps us recommend the right option."><input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} className={inputClass} /></Field>
            </div>
            {c.prohibitedNote && <p className="mt-4 flex items-start gap-2 text-xs text-muted"><Ban className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />{c.prohibitedNote}</p>}
            {highValue && careTier && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">For items worth this much we recommend {careTier.label} for careful handling.</p>}
          </Panel>
          <Panel title="Recipient">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name"><input value={recipient.name} onChange={(e) => setRecipient({ ...recipient, name: e.target.value })} className={inputClass} /></Field>
              <Field label="Phone" hint="So the driver can reach them."><input inputMode="tel" value={recipient.phone} onChange={(e) => setRecipient({ ...recipient, phone: e.target.value })} className={inputClass} /></Field>
            </div>
          </Panel>
          <Panel title="Delivery option">
            <div className="grid gap-2 sm:grid-cols-2">
              {tiers.map((t) => {
                const p = prices[t.value];
                return (
                  <button key={t.value} type="button" aria-pressed={tier === t.value} disabled={p === "error"} onClick={() => setTier(t.value)} className={`flex min-h-16 items-center justify-between gap-3 rounded-xl border p-3 text-left disabled:opacity-50 ${tier === t.value ? "border-brand-600 bg-brand-50" : "border-slate-200 bg-white"}`}>
                    <span><span className="block text-sm font-bold">{t.label}</span><span className="block text-xs text-muted">{p && p !== "error" && p.eta ? p.eta : t.subtitle}</span></span>
                    <span className="text-sm font-bold">{p && p !== "error" ? money(p.fare, market) : p === "error" ? "—" : pickup && dropoff ? "…" : ""}</span>
                  </button>
                );
              })}
            </div>
          </Panel>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Panel title="Review">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Option</dt><dd className="font-semibold">{tiers.find((t) => t.value === tier)?.label}</dd></div>
              <div className="flex justify-between gap-3 border-t border-slate-100 pt-2 text-base font-bold"><dt>Price</dt><dd>{money(chosen?.fare ?? null, market)}</dd></div>
            </dl>
            <div className="mt-4 space-y-2 text-sm">
              <label className={`flex min-h-11 items-center gap-2 rounded-xl border p-3 ${payWith === "wallet" ? "border-brand-600 bg-brand-50" : "border-slate-200"} ${!walletCovers ? "opacity-50" : ""}`}><input type="radio" name="dpay" disabled={!walletCovers} checked={payWith === "wallet"} onChange={() => setPayWith("wallet")} className="accent-brand-600" />Wallet ({money(wallet.data?.balance ?? null, market)})</label>
              <label className={`flex min-h-11 items-center gap-2 rounded-xl border p-3 ${payWith === "cash" ? "border-brand-600 bg-brand-50" : "border-slate-200"}`}><input type="radio" name="dpay" checked={payWith === "cash"} onChange={() => setPayWith("cash")} className="accent-brand-600" />Cash</label>
            </div>
            {error && <div className="mt-3"><ErrorNote error={error} /></div>}
            <div className="mt-4"><Button onClick={() => void send()} busy={busy} disabled={!ready}>Send package</Button></div>
            <p className="mt-3 text-xs text-muted">Sanga Ride charges for the delivery only, not the value of what you send.</p>
          </Panel>
        </aside>
      </div>
    </>
  );
}

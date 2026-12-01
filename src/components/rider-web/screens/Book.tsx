"use client";

import { Plus, Trash2, UserRound, Users } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PlacePicker, type Place } from "@/components/app-ui/PlacePicker";
import { normalisePhone, SignInForm } from "@/components/app-ui/SignInForm";
import { Button, ErrorNote, Field, Loading, Panel, inputClass, useLoad } from "@/components/app-ui/ui";
import { money } from "@/lib/business-portal/format";
import { amount, favorites, publicRider, rider, riderProxy, type Estimate, type RideClass } from "@/lib/rider-web/api";
import { riderHref } from "@/lib/rider-web/routes";
import { useRider } from "../RiderProvider";

const point = (p: Place) => ({ latitude: p.latitude, longitude: p.longitude, address: p.address, name: p.name });
type Who = { kind: "me" } | { kind: "other"; name: string; phone: string; passengerId?: string };

export function Book() {
  const { status, refresh } = useRider();
  const params = useSearchParams();
  const fromQuery = { pickup: params.get("pickup") ?? "", destination: params.get("destination") ?? params.get("dropoff") ?? "" };

  if (status === "loading") return <Loading label="Opening Sanga Ride" />;
  if (status === "signed_out") {
    return (
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_380px]">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Book a ride</h1>
          <p className="mt-2 text-muted">See prices for your trip, then sign in with your phone number to book. It&apos;s the same account as the Sanga Ride app.</p>
          <PricePlanner initial={fromQuery} />
        </div>
        <div className="rounded-[1.5rem] bg-white p-6 shadow-card">
          <SignInForm title="Sign in to continue" onSignedIn={refresh} />
        </div>
      </div>
    );
  }
  return <Booking initial={fromQuery} />;
}

const draftKey = "sanga-book-draft";
type Draft = { pickup: Place | null; dropoff: Place | null };
const readDraft = (): Draft | null => { try { return JSON.parse(window.sessionStorage.getItem(draftKey) ?? "null"); } catch { return null; } };
const saveDraft = (d: Draft) => { try { window.sessionStorage.setItem(draftKey, JSON.stringify(d)); } catch {} };

/** Prices before signing in: public ride classes and estimates for the chosen route (nothing is stored). */
function PricePlanner({ initial }: { initial: { pickup: string; destination: string } }) {
  const [pickup, setPickup] = useState<Place | null>(null);
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [rows, setRows] = useState<{ c: RideClass; price: number | null }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    saveDraft({ pickup, dropoff });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset prices for a new route
    setRows(null); setError(null);
    if (!pickup || !dropoff) return;
    let live = true;
    publicRider.classes(pickup).then(async (classes) => {
      const out = await Promise.all(classes.filter((c) => c.available !== false).map(async (c) => {
        const e = await publicRider.estimate({ rideClassId: c.id, pickup: point(pickup), dropoff: point(dropoff), pricingOption: "standard" }).catch(() => null);
        return { c, price: e ? amount(e.total) : null };
      }));
      if (live) setRows(out);
    }).catch((e: Error) => live && setError(e.message));
    return () => { live = false; };
  }, [pickup, dropoff]);
  return (
    <Panel title="Your trip" className="mt-6">
      <div className="space-y-4">
        <PlacePicker label="Pickup" value={pickup} onChange={setPickup} market="NG" proxyBase={riderProxy} initialQuery={initial.pickup} shortcuts={false} />
        <PlacePicker label="Drop-off" value={dropoff} onChange={setDropoff} market="NG" proxyBase={riderProxy} initialQuery={initial.destination} shortcuts={false} />
      </div>
      {error && <div className="mt-4"><ErrorNote error={error} /></div>}
      {pickup && dropoff && !rows && !error && <Loading label="Getting prices" />}
      {rows && (
        <ul className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {rows.map(({ c, price }) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <span><span className="block text-sm font-bold">{c.name}</span><span className="block text-xs text-muted">{c.tagline}</span></span>
              <span className="text-sm font-bold">{price === null ? "Unavailable" : money(price, "NG")}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">Estimated prices from Sanga Ride. Your exact price is confirmed when you book.</p>
    </Panel>
  );
}

function Booking({ initial }: { initial: { pickup: string; destination: string } }) {
  const router = useRouter();
  const { market } = useRider();
  // Carries the route chosen before signing in.
  const [draft] = useState<Draft | null>(() => (typeof window === "undefined" ? null : readDraft()));
  const [pickup, setPickup] = useState<Place | null>(draft?.pickup ?? null);
  const [dropoff, setDropoff] = useState<Place | null>(draft?.dropoff ?? null);
  const [preferred, setPreferred] = useState("");
  const favs = useLoad(() => favorites.list().catch(() => []), []);
  const [stops, setStops] = useState<(Place | null)[]>([]);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [who, setWho] = useState<Who>({ kind: "me" });
  const [classId, setClassId] = useState("");
  const [quotes, setQuotes] = useState<Record<string, Estimate | "error">>({});
  const [payWith, setPayWith] = useState<"wallet" | "cash">("cash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [minAt] = useState(() => new Date(Date.now() + 16 * 60_000).toISOString().slice(0, 16));
  const classes = useLoad(() => rider.classes(), []);
  const wallet = useLoad(() => rider.wallet().catch(() => null), []);
  const rules = useLoad(() => rider.rules().catch(() => null), []);

  const filledStops = stops.filter(Boolean) as Place[];
  const routeKey = [pickup, ...filledStops, dropoff].map((p) => (p ? `${p.latitude},${p.longitude}` : "")).join("|");
  const available = useMemo(() => (classes.data ?? []).filter((c) => c.available), [classes.data]);

  // A price for every ride class whenever the route changes, like the app's ride options.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clear stale prices for a new route
    setQuotes({});
    if (!pickup || !dropoff || !available.length) return;
    let live = true;
    for (const c of available) {
      rider.estimate({ rideClassId: c.id, pickup: point(pickup), dropoff: point(dropoff), stops: filledStops.map(point), pricingOption: "standard" })
        .then((e) => live && setQuotes((q) => ({ ...q, [c.id]: e })))
        .catch(() => live && setQuotes((q) => ({ ...q, [c.id]: "error" })));
    }
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey, available]);

  const quote = classId && quotes[classId] !== "error" ? (quotes[classId] as Estimate | undefined) : undefined;
  const total = amount(quote?.total);
  const walletCovers = total !== null && (wallet.data?.balance ?? 0) >= total;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- default to wallet when it covers the fare
  useEffect(() => { setPayWith(walletCovers ? "wallet" : "cash"); }, [walletCovers]);

  const whoReady = who.kind === "me" || Boolean(who.passengerId);
  const ready = pickup && dropoff && classId && total !== null && whoReady && (when === "now" || at);

  async function book() {
    if (!pickup || !dropoff) return;
    setBusy(true);
    setError(null);
    try {
      const ride = await rider.book({
        quoteId: quote?.quoteId,
        rideClassId: classId,
        pickup: point(pickup),
        dropoff: point(dropoff),
        stops: filledStops.map(point),
        pricingOption: "standard",
        paymentMethod: payWith,
        ...(preferred ? { preferredDriverId: preferred } : {}),
        bookedFor: who.kind === "me" ? "self" : "other",
        ...(who.kind === "other" ? { passengerId: who.passengerId } : {}),
        schedule: when === "now" ? { type: "now" } : { type: "later", scheduledFor: new Date(at).toISOString() },
        timezone: market === "US" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Africa/Lagos",
      });
      try { window.sessionStorage.removeItem(draftKey); } catch {}
      router.push(riderHref("trip", { id: ride.id }));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">Where to?</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Panel title="Route">
            <div className="space-y-4">
              <PlacePicker label="Pickup" value={pickup} onChange={setPickup} market={market} proxyBase={riderProxy} initialQuery={initial.pickup} />
              {stops.map((s, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="flex-1"><PlacePicker label={`Stop ${i + 1}`} value={s} onChange={(p) => setStops(stops.map((x, j) => (j === i ? p : x)))} market={market} proxyBase={riderProxy} /></div>
                  <button type="button" aria-label={`Remove stop ${i + 1}`} onClick={() => setStops(stops.filter((_, j) => j !== i))} className="mt-7 flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <PlacePicker label="Drop-off" value={dropoff} onChange={setDropoff} market={market} proxyBase={riderProxy} initialQuery={initial.destination} />
              {stops.length < Math.min(rules.data?.maxStops ?? 3, 3) && (
                <Button small variant="ghost" onClick={() => setStops([...stops, null])}><Plus className="h-4 w-4" />Add a stop</Button>
              )}
            </div>
          </Panel>

          <Panel title="When">
            <div className="flex flex-wrap gap-2">
              {(["now", "later"] as const).map((k) => <button key={k} type="button" aria-pressed={when === k} onClick={() => setWhen(k)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${when === k ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 bg-white"}`}>{k === "now" ? "Now" : "Schedule"}</button>)}
            </div>
            {when === "later" && <div className="mt-4 max-w-xs"><Field label="Pickup time" hint={`Up to ${rules.data?.windowDays ?? 7} days ahead.`}><input type="datetime-local" min={minAt} value={at} onChange={(e) => setAt(e.target.value)} className={inputClass} /></Field></div>}
          </Panel>

          <Panel title="Who's riding">
            <WhoPicker who={who} onChange={setWho} market={market} />
          </Panel>

          {(favs.data ?? []).length > 0 && (
            <Panel title="Favourite driver">
              <Field label="Ask a driver you liked first" hint="They get the request a few seconds before other drivers; if they don't take it, we find someone else.">
                <select value={preferred} onChange={(e) => setPreferred(e.target.value)} className={inputClass}>
                  <option value="">Any nearby driver</option>
                  {(favs.data ?? []).map((f) => <option key={f.driverId ?? f.id} value={f.driverId ?? f.id}>{f.displayName ?? f.firstName ?? "Driver"}</option>)}
                </select>
              </Field>
            </Panel>
          )}

          <Panel title="Choose a ride">
            {classes.loading ? <Loading /> : classes.error ? <ErrorNote error={classes.error} onRetry={classes.reload} /> : (
              <div className="grid gap-2 sm:grid-cols-2">
                {available.map((c: RideClass) => {
                  const q = quotes[c.id];
                  const price = q && q !== "error" ? money(amount(q.total), market) : q === "error" ? "Unavailable" : pickup && dropoff ? "…" : "";
                  return (
                    <button key={c.id} type="button" aria-pressed={classId === c.id} disabled={q === "error"} onClick={() => setClassId(c.id)} className={`flex min-h-16 items-center justify-between gap-3 rounded-xl border p-3 text-left disabled:opacity-50 ${classId === c.id ? "border-brand-600 bg-brand-50" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                      <span><span className="block text-sm font-bold">{c.name}</span><span className="block text-xs text-muted">{c.tagline} · up to {c.seatsMax}</span></span>
                      <span className={`text-sm font-bold ${price === "…" ? "animate-pulse text-muted" : ""}`}>{price}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {!pickup || !dropoff ? <p className="mt-3 text-xs text-muted">Add a pickup and drop-off to see prices.</p> : null}
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Panel title="Fare">
            {quote ? (
              <dl className="space-y-2 text-sm">
                {(quote.lines ?? []).map((l) => <div key={l.code + l.label} className="flex justify-between gap-3"><dt className="text-muted">{l.label}</dt><dd>{money(amount(l.amount), market)}</dd></div>)}
                <div className="flex justify-between gap-3 border-t border-slate-100 pt-2 text-base font-bold"><dt>Total</dt><dd>{money(total, market)}</dd></div>
                {quote.distanceKm ? <p className="text-xs text-muted">About {market === "US" ? `${Math.round(quote.distanceKm * 0.621)} mi` : `${Math.round(quote.distanceKm)} km`} · set by Sanga Ride before you book.</p> : null}
              </dl>
            ) : <p className="text-sm text-muted">Choose a ride to see the fare breakdown.</p>}
          </Panel>
          <Panel title="Pay with">
            <div className="space-y-2">
              <label className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm ${payWith === "wallet" ? "border-brand-600 bg-brand-50" : "border-slate-200"} ${!walletCovers ? "opacity-50" : ""}`}>
                <span className="flex items-center gap-2"><input type="radio" name="pay" checked={payWith === "wallet"} disabled={!walletCovers} onChange={() => setPayWith("wallet")} className="accent-brand-600" />Wallet</span>
                <span className="text-muted">{money(wallet.data?.balance ?? null, market)}</span>
              </label>
              <label className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${payWith === "cash" ? "border-brand-600 bg-brand-50" : "border-slate-200"}`}>
                <input type="radio" name="pay" checked={payWith === "cash"} onChange={() => setPayWith("cash")} className="accent-brand-600" />Cash to the driver
              </label>
              {total !== null && !walletCovers && <p className="text-xs text-muted">Your wallet doesn&apos;t cover this fare. <a href={riderHref("wallet")} className="font-semibold text-brand-700 hover:underline">Top up</a> or pay cash.</p>}
            </div>
          </Panel>
          {error && <ErrorNote error={error} />}
          <Button onClick={() => void book()} busy={busy} disabled={!ready}>{when === "now" ? "Book ride" : "Schedule ride"}</Button>
          <p className="text-xs text-muted">At pickup you&apos;ll check your driver and vehicle (Match Check), then share your Trip PIN.</p>
        </aside>
      </div>
    </>
  );
}

/** Ride for yourself, or for someone else whose phone is verified with a code (they get a secure trip link). */
function WhoPicker({ who, onChange, market }: { who: Who; onChange: (w: Who) => void; market: "NG" | "US" }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode() {
    setBusy(true); setError(null);
    try { const p = await rider.addPassenger(name.trim(), normalisePhone(phone, market)); setPendingId(p.id); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function verify() {
    if (!pendingId) return;
    setBusy(true); setError(null);
    try { await rider.verifyPassenger(pendingId, code.trim()); onChange({ kind: "other", name: name.trim(), phone: normalisePhone(phone, market), passengerId: pendingId }); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" aria-pressed={who.kind === "me"} onClick={() => onChange({ kind: "me" })} className={`flex min-h-11 items-center gap-2 rounded-xl border p-3 text-sm font-semibold ${who.kind === "me" ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 bg-white"}`}><UserRound className="h-4 w-4" />Me</button>
        <button type="button" aria-pressed={who.kind === "other"} onClick={() => onChange({ kind: "other", name: "", phone: "" })} className={`flex min-h-11 items-center gap-2 rounded-xl border p-3 text-sm font-semibold ${who.kind === "other" ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 bg-white"}`}><Users className="h-4 w-4" />Someone else</button>
      </div>
      {who.kind === "other" && (who.passengerId ? (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{who.name} ({who.phone}) is verified. They&apos;ll get a text with a secure link to their trip, including their driver, Match Check and Trip PIN. You pay for the ride.</p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted">We&apos;ll text them a code to confirm their number. They don&apos;t need the app.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Their name"><input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></Field>
            <Field label="Their phone"><input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} /></Field>
          </div>
          {pendingId && <Field label="Code they received"><input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))} className={`${inputClass} max-w-[12rem] tracking-[0.3em]`} /></Field>}
          {error && <ErrorNote error={error} />}
          {pendingId ? <Button small onClick={() => void verify()} busy={busy} disabled={code.length < 4}>Confirm</Button> : <Button small onClick={() => void sendCode()} busy={busy} disabled={name.trim().length < 2 || phone.replace(/\D/g, "").length < 7}>Send code</Button>}
        </div>
      ))}
    </div>
  );
}

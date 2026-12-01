"use client";

import { useEffect, useState } from "react";
import { PlacePicker, type Place } from "@/components/app-ui/PlacePicker";
import { groups, rides, type RideClass } from "@/lib/business-portal/api";
import { label, money, normalisePhone } from "@/lib/business-portal/format";
import { useBusiness, usePortal } from "../PortalProvider";
import { Button, ComingSoon, ErrorNote, Field, Loading, PageHeader, Panel, inputClass, portalHref, useLoad } from "../ui";

type Who = "me" | "employee" | "guest";
type Stop = Place | null;

const amountOf = (v: unknown): number | null => (typeof v === "number" ? v : v && typeof v === "object" && "amount" in v ? Number((v as { amount: number }).amount) : null);

export function BookRide() {
  const business = useBusiness();
  const { market } = usePortal();
  const [who, setWho] = useState<Who>("me");
  const [pickup, setPickup] = useState<Stop>(null);
  const [dropoff, setDropoff] = useState<Stop>(null);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [classId, setClassId] = useState("");
  const [purpose, setPurpose] = useState("");
  const [details, setDetails] = useState("");
  const [quote, setQuote] = useState<{ total: number | null; quoteId?: string; lines: { label: string; amount: number | null }[]; distanceKm?: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ ref?: string; approval?: boolean } | null>(null);
  const [minAt] = useState(() => new Date(Date.now() + 15 * 60_000).toISOString().slice(0, 16));
  const classes = useLoad(() => rides.classes(), []);
  const wallet = useLoad(() => groups.wallet(business.id).catch(() => null), [business.id]);

  const allowed = business.policy?.allowedClasses ?? business.company?.policyAllowedClasses;
  const [guest, setGuest] = useState<{ name: string; phone: string; code: string; pendingId: string | null; passengerId: string | null }>({ name: "", phone: "", code: "", pendingId: null, passengerId: null });
  const [guestBusy, setGuestBusy] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const options = (classes.data ?? []).filter((c) => c.available && (!allowed?.length || allowed.includes(c.code)));
  const canBook = business.me.permissions.bookRides || business.me.role === "booker";
  const canBookForOthers = business.me.permissions.bookForOthers || ["admin", "owner", "booker"].includes(business.me.role);
  const riding = who === "me" || (who === "guest" && Boolean(guest.passengerId));
  const ready = riding && pickup && dropoff && classId && purpose.trim() && (when === "now" || at);

  // A fresh quote whenever the trip changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clear a stale quote when inputs change
    setQuote(null);
    if (!pickup || !dropoff || !classId) return;
    let live = true;
    rides.estimate({ rideClassId: classId, pickup: point(pickup), dropoff: point(dropoff) })
      .then((e) => live && setQuote({
        total: amountOf(e.total),
        quoteId: e.quoteId as string | undefined,
        distanceKm: e.distanceKm as number | undefined,
        lines: ((e.lines as { label: string; amount: unknown }[] | undefined) ?? []).map((l) => ({ label: l.label, amount: amountOf(l.amount) })),
      }))
      .catch((err: Error) => live && setError(err.message));
    return () => { live = false; };
  }, [pickup, dropoff, classId]);

  async function book() {
    if (!pickup || !dropoff) return;
    setBusy(true);
    setError(null);
    try {
      const res = await rides.create({
        quoteId: quote?.quoteId,
        rideClassId: classId,
        pickup: point(pickup),
        dropoff: point(dropoff),
        // A guest ride is booked for someone else and paid by the company (board #289); the guest
        // gets the secure passenger link with Match Check and the PIN.
        bookedFor: who === "guest" ? "other" : "business",
        ...(who === "guest" ? { passengerId: guest.passengerId } : {}),
        business: { profileId: business.id, purpose: purpose.trim(), details: details.trim() || undefined, paymentSource: "company_wallet" },
        // The company pays from its wallet. If the wallet can't cover the quote we stop here
        // rather than turn it into a cash ride without saying so.
        paymentMethod: "wallet",
        schedule: when === "now" ? { type: "now" } : { type: "later", scheduledFor: new Date(at).toISOString() },
        timezone: market === "US" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Africa/Lagos",
      });
      setDone({ ref: (res.ref as string) ?? (res.id as string), approval: Boolean(res.approvalRequired) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!canBook) return <ComingSoon title="You can't book business rides" text="Ask an admin of this business to turn on Book business rides for you." />;

  if (done) {
    return (
      <>
        <PageHeader title={done.approval ? "Waiting for approval" : when === "now" ? "Finding your driver" : "Ride scheduled"} back={{ label: "Rides", href: portalHref("rides") }} />
        <Panel>
          <p className="text-sm text-muted">
            {done.approval ? "This ride is over your limit, so an admin needs to approve it." : who === "guest" ? `${guest.name} will get a text with their secure trip link: driver, vehicle, Match Check and Trip PIN.` : when === "now" ? "We're matching a driver now. Open the Sanga Ride app to follow the ride, check your driver and share your Trip PIN." : "Your business ride is booked. You'll get your driver's details in the Sanga Ride app before pickup."}
            {done.ref && <> Reference <strong className="text-ink">{done.ref}</strong>.</>}
          </p>
          <div className="mt-5 flex gap-2"><Button href={portalHref("rides")}>See rides</Button><Button variant="secondary" onClick={() => { setDone(null); setQuote(null); }}>Book another</Button></div>
        </Panel>
      </>
    );
  }

  const short = quote?.total !== null && quote?.total !== undefined && wallet.data && wallet.data.balance < quote.total;

  return (
    <>
      <PageHeader title="Book a ride" description="Book a business ride paid from the company wallet. The prices shown come from Sanga Ride and are confirmed when you book." back={{ label: "Rides", href: portalHref("rides") }} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel title="1. Who is riding?">
            <div role="radiogroup" aria-label="Who is riding" className="grid gap-2 sm:grid-cols-3">
              {([["me", "Me"], ["employee", "Someone in the business"], ["guest", "A guest"]] as [Who, string][]).map(([k, t]) => (
                <button key={k} type="button" role="radio" aria-checked={who === k} onClick={() => setWho(k)} className={`min-h-11 rounded-xl border px-3 py-2 text-left text-sm font-semibold ${who === k ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 hover:border-slate-300"}`}>{t}</button>
              ))}
            </div>
            {who === "employee" && (
              <div className="mt-4"><ComingSoon title="Booking for someone in the business" text="Booking a ride on another member's limits isn't available in the Sanga Ride API yet. Book them as a guest, or they can book for themselves in the app." /></div>
            )}
            {who === "guest" && !canBookForOthers && <p className="mt-4 text-sm text-muted">Ask an admin to let you book for others.</p>}
            {who === "guest" && canBookForOthers && (guest.passengerId ? (
              <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{guest.name} is confirmed. They&apos;ll get a text with a secure trip link (driver, Match Check and Trip PIN). The company pays.</p>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-muted">We text your guest a code to confirm their number. They don&apos;t need the app.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Guest's name"><input value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} className={inputClass} /></Field>
                  <Field label="Guest's phone"><input inputMode="tel" value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} className={inputClass} /></Field>
                </div>
                {guest.pendingId && <Field label="Code they received"><input inputMode="numeric" value={guest.code} onChange={(e) => setGuest({ ...guest, code: e.target.value.replace(/\D/g, "").slice(0, 8) })} className={`${inputClass} max-w-[12rem] tracking-[0.3em]`} /></Field>}
                {guestError && <ErrorNote error={guestError} />}
                {guest.pendingId ? (
                  <Button small busy={guestBusy} disabled={guest.code.length < 4} onClick={async () => { setGuestBusy(true); setGuestError(null); try { await rides.verifyPassenger(guest.pendingId!, guest.code.trim()); setGuest({ ...guest, passengerId: guest.pendingId }); } catch (e) { setGuestError((e as Error).message); } finally { setGuestBusy(false); } }}>Confirm</Button>
                ) : (
                  <Button small busy={guestBusy} disabled={guest.name.trim().length < 2 || guest.phone.replace(/\D/g, "").length < 7} onClick={async () => { setGuestBusy(true); setGuestError(null); try { const p = await rides.addPassenger({ fullName: guest.name.trim(), phone: normalisePhone(guest.phone, market) }); setGuest({ ...guest, pendingId: p.id }); } catch (e) { setGuestError((e as Error).message); } finally { setGuestBusy(false); } }}>Send code</Button>
                )}
              </div>
            ))}
          </Panel>

          {riding && (
            <>
              <Panel title="2. Where?">
                <div className="space-y-4">
                  <PlacePicker label="Pickup" value={pickup} onChange={setPickup} market={market} proxyBase="/api/business/proxy" />
                  <PlacePicker label="Drop-off" value={dropoff} onChange={setDropoff} market={market} proxyBase="/api/business/proxy" />
                </div>
              </Panel>
              <Panel title="3. When?">
                <div className="flex flex-wrap gap-2">
                  {(["now", "later"] as const).map((k) => (
                    <button key={k} type="button" aria-pressed={when === k} onClick={() => setWhen(k)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${when === k ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200"}`}>{k === "now" ? "Now" : "Schedule"}</button>
                  ))}
                </div>
                {when === "later" && <div className="mt-4 max-w-xs"><Field label="Pickup time"><input type="datetime-local" value={at} min={minAt} onChange={(e) => setAt(e.target.value)} className={inputClass} /></Field></div>}
              </Panel>
              <Panel title="4. Ride class">
                {classes.loading ? <Loading /> : classes.error ? <ErrorNote error={classes.error} onRetry={classes.reload} /> : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {options.map((c: RideClass) => (
                      <button key={c.id} type="button" aria-pressed={classId === c.id} onClick={() => setClassId(c.id)} className={`min-h-11 rounded-xl border p-3 text-left ${classId === c.id ? "border-brand-600 bg-brand-50" : "border-slate-200 hover:border-slate-300"}`}>
                        <span className="block text-sm font-bold">{c.name}</span>
                        <span className="block text-xs text-muted">{c.tagline} · {c.seatsMax > 1 ? `up to ${c.seatsMax}` : "1"} seat{c.seatsMax > 1 ? "s" : ""}</span>
                      </button>
                    ))}
                  </div>
                )}
                {allowed?.length ? <p className="mt-3 text-xs text-muted">Only the ride classes your business allows are shown.</p> : null}
              </Panel>
              <Panel title="5. Purpose">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Purpose" hint="Required. Shown on the business ride history."><input maxLength={80} required value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Client meeting" className={inputClass} /></Field>
                  <Field label="Notes (optional)"><input maxLength={120} value={details} onChange={(e) => setDetails(e.target.value)} className={inputClass} /></Field>
                </div>
              </Panel>
            </>
          )}
        </div>

        {riding && (
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <Panel title="Review">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted">Paid by</dt><dd className="text-right font-semibold">{business.name}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Company wallet</dt><dd>{money(wallet.data?.balance ?? null, market, wallet.data?.currency)}</dd></div>
                {quote?.lines.map((l) => <div key={l.label} className="flex justify-between gap-3"><dt className="text-muted">{label(l.label)}</dt><dd>{money(l.amount, market)}</dd></div>)}
                <div className="flex justify-between gap-3 border-t border-slate-100 pt-2 text-base font-bold"><dt>Price</dt><dd>{quote ? money(quote.total, market) : pickup && dropoff && classId ? "…" : "—"}</dd></div>
              </dl>
              {short && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">The company wallet doesn&apos;t cover this price. <a href={portalHref("money/top-up")} className="font-semibold underline">Top up the wallet</a> first; depending on your limit settings the ride may need approval.</p>}
              {error && <div className="mt-3"><ErrorNote error={error} /></div>}
              <div className="mt-4"><Button onClick={() => void book()} busy={busy} disabled={!ready || !quote || Boolean(short)}>{when === "now" ? "Book now" : "Schedule ride"}</Button></div>
              <p className="mt-3 text-xs text-muted">Follow the ride, check your driver and share your Trip PIN in the Sanga Ride app.</p>
            </Panel>
          </aside>
        )}
      </div>
    </>
  );
}

const point = (p: Place) => ({ latitude: p.latitude, longitude: p.longitude, address: p.address, name: p.name });

"use client";

import { AlertTriangle, Car, Check, KeyRound, Share2, ShieldAlert, Star } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Dialog, Empty, ErrorNote, Field, Loading, Panel, inputClass, useToast } from "@/components/app-ui/ui";
import { dateTime, label, money } from "@/lib/business-portal/format";
import { amount, favorites, onTrip, rider, searching, siteLink, vehicleLine, type Offer, type Payment, type Pin, type Ride } from "@/lib/rider-web/api";
import { riderHref } from "@/lib/rider-web/routes";
import { useRider } from "../RiderProvider";

const POLL_MS = 4000;

export function Trip() {
  const id = useSearchParams().get("id");
  const { market, refresh } = useRider();
  const [ride, setRide] = useState<Ride | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const r = await rider.ride(id);
      setRide(r);
      setError(null);
      if (searching(r.status)) setOffers(await rider.offers(id).catch(() => []));
      else setOffers([]);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  // Loads once, then follows the ride every few seconds only while it is live.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load
  useEffect(() => { void load(); }, [load]);
  const live = !ride || searching(ride.status) || onTrip(ride.status);
  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(t);
  }, [live, load]);

  if (!id) return <Empty title="No trip selected" action={<Button href={riderHref()}>Book a ride</Button>} />;
  if (!ride) return error ? <ErrorNote error={error} onRetry={load} /> : <Loading label="Loading your trip" />;

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold text-muted">{ride.ref} · {ride.rideClass?.name ?? label(ride.kind)}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{headline(ride, now)}</h1>
        </div>
        {error && <ErrorNote error={error} onRetry={load} />}
        <Stage ride={ride} offers={offers} reload={load} onDone={refresh} market={market} />
      </div>
      <aside className="space-y-4">
        <RouteCard ride={ride} market={market} />
        {(onTrip(ride.status) || searching(ride.status)) && <SafetyActions ride={ride} />}
      </aside>
    </div>
  );
}

function headline(r: Ride, now: number) {
  if (r.status === "scheduled" || (r.scheduledFor && searching(r.status) && new Date(r.scheduledFor).getTime() > now + 10 * 60_000)) return "Ride scheduled";
  return ({
    searching: "Finding drivers", checking: "Finding drivers", sending: "Finding drivers", requested: "Finding drivers", offers: "Choose your driver",
    accepted: "Your driver is on the way", driver_arrived: "Your driver has arrived", pin_verified: "PIN confirmed", in_progress: "On the way",
    arrived_at_dropoff: "You've arrived", payment_pending: "Time to pay", completed: "Trip complete", cancelled: "Trip cancelled", no_driver_found: "No driver found",
  } as Record<string, string>)[r.status] ?? "Your trip";
}

function Stage({ ride, offers, reload, onDone, market }: { ride: Ride; offers: Offer[]; reload: () => Promise<void>; onDone: () => Promise<void>; market: "NG" | "US" }) {
  if (ride.status === "no_driver_found") return <NoDriver ride={ride} reload={reload} />;
  if (searching(ride.status)) return offers.length ? <Offers ride={ride} offers={offers} reload={reload} market={market} /> : <Searching ride={ride} reload={reload} />;
  if (ride.status === "accepted") return <DriverCard ride={ride} />;
  if (ride.status === "driver_arrived") return <><DriverCard ride={ride} /><MatchCheckAndPin ride={ride} reload={reload} /></>;
  if (ride.status === "pin_verified" || ride.status === "in_progress") return <><DriverCard ride={ride} /><Panel><p className="text-sm text-muted">Enjoy the ride. Share your trip with someone you trust, and use SOS if you ever feel unsafe.</p></Panel></>;
  if (ride.status === "arrived_at_dropoff" || ride.status === "payment_pending") return <PaymentStep ride={ride} reload={reload} market={market} />;
  if (ride.status === "completed") return <Completed ride={ride} onDone={onDone} market={market} />;
  if (ride.status === "cancelled") return <Panel><p className="text-sm text-muted">{ride.cancellationReason ?? "This trip was cancelled."}</p><div className="mt-4"><Button href={riderHref()}>Book another ride</Button></div></Panel>;
  return <Panel><p className="text-sm text-muted">Status: {label(ride.status)}</p></Panel>;
}

function Searching({ ride, reload }: { ride: Ride; reload: () => Promise<void> }) {
  const deadline = ride.matching?.expiresAt ? new Date(ride.matching.expiresAt).getTime() : null;
  const left = useCountdown(deadline);
  const [now] = useState(() => Date.now());
  const scheduled = ride.scheduledFor && new Date(ride.scheduledFor).getTime() > now + 10 * 60_000;
  return (
    <Panel>
      <div className="flex items-center gap-4">
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-brand-50"><Car className="h-6 w-6 text-brand-600" /><span className="absolute inset-0 animate-ping rounded-full bg-brand-200/50" /></span>
        <div>
          <p className="font-semibold">{scheduled ? `Booked for ${dateTime(ride.scheduledFor, "NG")}` : "Sending your request to nearby drivers"}</p>
          <p className="text-sm text-muted">{scheduled ? "We'll find your driver before pickup and let you know in the app." : left !== null ? `Searching… ${Math.ceil(left)}s` : "Searching…"}</p>
        </div>
      </div>
      <div className="mt-5"><CancelButton ride={ride} reload={reload} /></div>
    </Panel>
  );
}

function Offers({ ride, offers, reload, market }: { ride: Ride; offers: Offer[]; reload: () => Promise<void>; market: "NG" | "US" }) {
  const toast = useToast();
  const [hold, setHold] = useState<{ offer: Offer; expiresAt: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const left = useCountdown(hold?.expiresAt ?? null);
  const activeHold = hold && !(left !== null && left <= 0) ? hold : null;

  async function accept(o: Offer) {
    setBusy(o.id);
    try {
      const h = await rider.acceptOffer(ride.id, o.id);
      setHold({ offer: o, expiresAt: h.expiresAt ? new Date(h.expiresAt).getTime() : Date.now() + 120_000 });
    } catch (e) { toast((e as Error).message); }
    finally { setBusy(null); }
  }
  async function confirm() {
    if (!activeHold) return;
    setBusy("confirm");
    try { await rider.confirmOffer(ride.id, activeHold.offer.id); toast("Driver confirmed"); await reload(); }
    catch (e) { toast((e as Error).message); setHold(null); }
    finally { setBusy(null); }
  }

  if (activeHold) {
    const d = activeHold.offer.driver;
    return (
      <Panel title="Confirm your driver">
        <DriverSummary driver={d} eta={activeHold.offer.etaMin} />
        <p className="mt-4 text-sm text-muted">Fare {money(amount(activeHold.offer.fee ?? activeHold.offer.amount ?? activeHold.offer.riderFare), market)}. Confirm within {left !== null ? Math.max(0, Math.ceil(left)) : 120}s or the driver is released.</p>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => void confirm()} busy={busy === "confirm"}>Confirm driver</Button>
          <Button variant="secondary" onClick={async () => { await rider.releaseHold(ride.id).catch(() => null); setHold(null); }}>Back to offers</Button>
        </div>
      </Panel>
    );
  }
  return (
    <Panel title={`${offers.length} driver${offers.length > 1 ? "s" : ""} available`}>
      <ul className="divide-y divide-slate-100">
        {offers.map((o) => (
          <li key={o.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
            <div className="flex-1"><DriverSummary driver={o.driver} eta={o.etaMin} /></div>
            <div className="flex items-center gap-3">
              <span className="text-lg font-extrabold">{money(amount(o.counterOfferAmount ?? o.fee ?? o.amount ?? o.riderFare), market)}</span>
              <Button small variant="secondary" onClick={() => void rider.ignoreOffer(ride.id, o.id).then(reload).catch(() => null)}>Ignore</Button>
              <Button small onClick={() => void accept(o)} busy={busy === o.id}>Accept</Button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4"><CancelButton ride={ride} reload={reload} /></div>
    </Panel>
  );
}

function DriverSummary({ driver, eta }: { driver: Ride["driver"]; eta?: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface text-sm font-bold">
        {/* Driver photos are short-lived signed URLs from the API's storage; next/image can't cache them. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {driver?.photoUrl ? <img src={driver.photoUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : (driver?.firstName ?? driver?.displayName ?? "D").slice(0, 1)}
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{driver?.displayName ?? driver?.firstName ?? "Driver"} {driver?.rating ? <span className="inline-flex items-center gap-0.5 text-xs text-muted"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{driver.rating.toFixed(1)}</span> : null}</p>
        <p className="truncate text-sm text-muted">{[vehicleLine(driver), driver?.vehicle?.plateNumber, eta ? `${eta} min away` : ""].filter(Boolean).join(" · ")}</p>
      </div>
    </div>
  );
}

function DriverCard({ ride }: { ride: Ride }) {
  const v = ride.driver?.vehicle;
  return (
    <Panel title="Your driver">
      <DriverSummary driver={ride.driver} />
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div className="rounded-xl bg-surface p-3"><dt className="text-xs text-muted">Plate</dt><dd className="text-base font-extrabold tracking-wide">{v?.plateNumber ?? "—"}</dd></div>
        <div className="rounded-xl bg-surface p-3"><dt className="text-xs text-muted">Vehicle</dt><dd className="font-semibold">{[vehicleLine(ride.driver), v?.year].filter(Boolean).join(" · ") || "—"}</dd></div>
        {ride.driver?.ridesCompleted ? <div className="rounded-xl bg-surface p-3"><dt className="text-xs text-muted">Trips</dt><dd className="font-semibold">{ride.driver.ridesCompleted}</dd></div> : null}
      </dl>
      {ride.status === "accepted" && <div className="mt-4"><CancelButton ride={ride} reload={async () => {}} /></div>}
    </Panel>
  );
}

/** Match Check comes first; the Trip PIN is shown only after the rider confirms the match. */
function MatchCheckAndPin({ ride, reload }: { ride: Ride; reload: () => Promise<void> }) {
  const toast = useToast();
  const [checked, setChecked] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const [pin, setPin] = useState<Pin | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmMatch() {
    setBusy(true);
    try { await rider.matchCheck(ride.id, true); setChecked(true); setPin(await rider.revealPin(ride.id)); }
    catch (e) { toast((e as Error).message); }
    finally { setBusy(false); }
  }
  async function reportMismatch() {
    setBusy(true);
    try { await rider.matchCheck(ride.id, false, "driver_or_vehicle_mismatch"); setMismatch(true); await reload(); }
    catch (e) { toast((e as Error).message); }
    finally { setBusy(false); }
  }

  if (mismatch) {
    return (
      <Panel>
        <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-950"><AlertTriangle className="h-5 w-5 shrink-0" /><p><strong>Don&apos;t get in and don&apos;t share your PIN.</strong> Move somewhere safe. We&apos;ve recorded the mismatch. For immediate danger, call local emergency services.</p></div>
      </Panel>
    );
  }
  if (!checked) {
    return (
      <Panel title="Match Check">
        <p className="text-sm text-muted">Before you get in, check the person and the car match what you see here: the driver&apos;s photo and name, the vehicle and the plate <strong className="text-ink">{ride.driver?.vehicle?.plateNumber ?? ""}</strong>.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => void confirmMatch()} busy={busy}><Check className="h-4 w-4" />Yes, it matches</Button>
          <Button variant="danger" onClick={() => void reportMismatch()} disabled={busy}>Something doesn&apos;t match</Button>
        </div>
      </Panel>
    );
  }
  const digits = pin?.pin ?? pin?.code;
  return (
    <Panel title="Your Trip PIN">
      <p className="text-sm text-muted">Tell this PIN to the driver you just checked. They enter it to start the trip.</p>
      <p className="mt-4 flex items-center gap-3 text-4xl font-extrabold tracking-[0.4em]"><KeyRound className="h-7 w-7 text-brand-600" />{digits ?? "····"}</p>
      {pin?.expiresAt && <p className="mt-2 text-xs text-muted">Expires {dateTime(pin.expiresAt, "NG")}.</p>}
      <div className="mt-4"><Button small variant="secondary" onClick={async () => setPin(await rider.regeneratePin(ride.id))}>Get a new PIN</Button></div>
    </Panel>
  );
}

function PaymentStep({ ride, reload, market }: { ride: Ride; reload: () => Promise<void>; market: "NG" | "US" }) {
  const toast = useToast();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { rider.payment(ride.id).then(setPayment).catch(() => null); }, [ride.id, ride.status]);
  async function pay(method: "cash" | "wallet") {
    setBusy(method);
    try { setPayment(await rider.pay(ride.id, method)); await reload(); }
    catch (e) { toast((e as Error).message); }
    finally { setBusy(null); }
  }
  return (
    <Panel title="Pay for your trip">
      <p className="text-3xl font-extrabold">{money(payment?.totalDue ?? ride.finalFare ?? ride.agreedFare ?? null, market)}</p>
      {payment?.status === "awaiting_driver" || payment?.method === "cash" ? (
        <p className="mt-3 text-sm text-muted">Pay the driver in cash. The trip completes once they confirm they&apos;ve been paid.</p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {(payment?.allowedMethods ?? ["cash", "wallet"]).includes("wallet") && <Button onClick={() => void pay("wallet")} busy={busy === "wallet"}>Pay from wallet</Button>}
          {(payment?.allowedMethods ?? ["cash", "wallet"]).includes("cash") && <Button variant="secondary" onClick={() => void pay("cash")} busy={busy === "cash"}>Pay cash</Button>}
        </div>
      )}
    </Panel>
  );
}

function Completed({ ride, onDone, market }: { ride: Ride; onDone: () => Promise<void>; market: "NG" | "US" }) {
  const toast = useToast();
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [review, setReview] = useState("");
  const [rated, setRated] = useState(Boolean(ride.rating));
  const [options, setOptions] = useState<{ code: string; label: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [faved, setFaved] = useState(false);
  useEffect(() => { rider.ratingTags().then(setOptions).catch(() => null); }, []);
  return (
    <>
      <Panel title="Receipt">
        <p className="text-3xl font-extrabold">{money(ride.finalFare ?? ride.agreedFare ?? null, market)}</p>
        <p className="mt-1 text-sm text-muted">Paid with {label(ride.payment?.method ?? ride.paymentMethod)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button small variant="secondary" href={riderHref("activity", { id: ride.id })}>View full receipt</Button>
          {ride.driver?.id && (faved ? <span className="inline-flex min-h-9 items-center text-sm font-semibold text-emerald-700">Saved to favourites</span> : (
            <Button small variant="ghost" onClick={async () => { try { await favorites.add(ride.driver!.id); setFaved(true); toast("Driver added to favourites"); } catch (e) { toast((e as Error).message); } }}><Star className="h-4 w-4" />Add {ride.driver.displayName ?? "driver"} to favourites</Button>
          ))}
        </div>
      </Panel>
      {!rated && (
        <Panel title="Rate your driver">
          <div className="flex gap-1" role="radiogroup" aria-label="Stars">
            {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setStars(n)} className="flex h-11 w-11 items-center justify-center"><Star className={`h-7 w-7 ${n <= stars ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} /></button>)}
          </div>
          {stars > 0 && (
            <>
              <div className="mt-3 flex flex-wrap gap-2">{options.map((t) => <button key={t.code} type="button" aria-pressed={tags.includes(t.code)} onClick={() => setTags(tags.includes(t.code) ? tags.filter((x) => x !== t.code) : [...tags, t.code])} className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${tags.includes(t.code) ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200"}`}>{t.label}</button>)}</div>
              <div className="mt-3"><Field label="Anything to add? (optional)"><input maxLength={500} value={review} onChange={(e) => setReview(e.target.value)} className={inputClass} /></Field></div>
              <div className="mt-4"><Button busy={busy} onClick={async () => { setBusy(true); try { await rider.rate(ride.id, stars, tags, review); setRated(true); toast("Thanks for your rating"); await onDone(); } catch (e) { toast((e as Error).message); } finally { setBusy(false); } }}>Submit rating</Button></div>
            </>
          )}
        </Panel>
      )}
    </>
  );
}

function NoDriver({ ride, reload }: { ride: Ride; reload: () => Promise<void> }) {
  const toast = useToast();
  return (
    <Panel>
      <p className="text-sm text-muted">No driver accepted in time. You can try again or change your trip.</p>
      <div className="mt-4 flex gap-2">
        <Button onClick={async () => { try { await rider.retry(ride.id); await reload(); } catch (e) { toast((e as Error).message); } }}>Try again</Button>
        <Button variant="secondary" href={riderHref()}>Change trip</Button>
      </div>
    </Panel>
  );
}

function CancelButton({ ride, reload }: { ride: Ride; reload: () => Promise<void> }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Button variant="danger" small onClick={async () => {
        setOpen(true);
        const p = await rider.cancelPreview(ride.id).catch(() => null);
        const fee = amount(p?.fee ?? p?.feeAmount ?? null);
        setNotice(p?.message ?? (fee ? `A cancellation fee of ${money(fee, "NG")} applies.` : "You can cancel for free now."));
      }}>Cancel ride</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Cancel this ride?">
        <p className="text-sm text-muted">{notice ?? "Checking whether a fee applies…"}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>Keep ride</Button>
          <Button variant="danger" busy={busy} onClick={async () => { setBusy(true); try { await rider.cancel(ride.id); setOpen(false); await reload(); } catch (e) { toast((e as Error).message); } finally { setBusy(false); } }}>Cancel ride</Button>
        </div>
      </Dialog>
    </>
  );
}

function RouteCard({ ride, market }: { ride: Ride; market: "NG" | "US" }) {
  return (
    <Panel title="Trip">
      <ol className="space-y-3 text-sm">
        <li><span className="text-xs font-semibold text-muted">Pickup</span><p className="font-semibold">{ride.pickup?.name ?? ride.pickup?.address}</p></li>
        {(ride.stops ?? []).map((s, i) => <li key={i}><span className="text-xs font-semibold text-muted">Stop {i + 1}</span><p className="font-semibold">{s.name ?? s.address}</p></li>)}
        <li><span className="text-xs font-semibold text-muted">Drop-off</span><p className="font-semibold">{ride.dropoff?.name ?? ride.dropoff?.address}</p></li>
      </ol>
      <div className="mt-4 flex justify-between border-t border-slate-100 pt-3 text-sm"><span className="text-muted">Fare</span><span className="font-bold">{money(ride.finalFare ?? ride.agreedFare ?? ride.riderFare ?? null, market)}</span></div>
      {ride.passenger && <p className="mt-2 text-xs text-muted">For {ride.passenger.fullName ?? ride.passenger.name}</p>}
      <div className="mt-2"><Badge>{label(ride.status)}</Badge></div>
    </Panel>
  );
}

/** Share the trip and SOS. SOS alerts the rider's emergency contacts and the safety team after a short grace period. */
function SafetyActions({ ride }: { ride: Ride }) {
  const toast = useToast();
  const [sos, setSos] = useState<{ id: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const center = useSafetyNumber();
  async function share() {
    try {
      const url = siteLink((await rider.share(ride.id)).url, "trip");
      if (navigator.share) await navigator.share({ title: "My Sanga Ride trip", url }).catch(() => null);
      else { await navigator.clipboard.writeText(url); toast("Trip link copied"); }
    } catch (e) { toast((e as Error).message); }
  }
  async function trigger() {
    setBusy(true);
    try {
      const loc = await new Promise<{ latitude: number; longitude: number } | undefined>((resolve) => {
        if (!navigator.geolocation) return resolve(undefined);
        navigator.geolocation.getCurrentPosition((p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }), () => resolve(undefined), { timeout: 5000 });
      });
      setSos(await rider.sos(ride.id, loc));
      setConfirm(false);
    } catch (e) { toast((e as Error).message); }
    finally { setBusy(false); }
  }
  return (
    <Panel title="Safety">
      <div className="space-y-2">
        <Button variant="secondary" onClick={() => void share()}><Share2 className="h-4 w-4" />Share trip</Button>
        {sos ? (
          <div className="rounded-xl bg-red-50 p-3 text-sm text-red-900">
            <p className="font-semibold">SOS sent.</p>
            <p className="mt-1">Your emergency contacts and our safety team are being alerted. For immediate danger call <a href={`tel:${center}`} className="font-bold underline">{center}</a>.</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={async () => { await rider.cancelSos(sos.id).catch(() => null); setSos(null); toast("SOS cancelled"); }}>Cancel SOS</button>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setConfirm(true)}><ShieldAlert className="h-4 w-4" />SOS</Button>
        )}
      </div>
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Send SOS?">
        <p className="text-sm text-muted">This alerts your emergency contacts and the Sanga Ride safety team with your trip and location. For immediate danger, call <a href={`tel:${center}`} className="font-bold text-ink underline">{center}</a> first.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirm(false)}>Not now</Button><Button variant="danger" busy={busy} onClick={() => void trigger()}>Send SOS</Button></div>
      </Dialog>
    </Panel>
  );
}

function useSafetyNumber() {
  const { market } = useRider();
  const [n, setN] = useState(market === "US" ? "911" : "112");
  useEffect(() => { rider.safetyCenter().then((c) => c.emergencyNumber && setN(c.emergencyNumber)).catch(() => null); }, []);
  return n;
}

function useCountdown(until: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [until]);
  return until ? (until - now) / 1000 : null;
}

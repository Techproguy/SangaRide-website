"use client";

import { AlertTriangle, Check, KeyRound, MapPin, Package, ShieldAlert } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Button, Dialog, ErrorNote, Field, Loading, Panel, inputClass } from "@/components/app-ui/ui";
import { fetchPublic, freshness, LinkFrame, postPublic } from "./Frame";

type Vehicle = { colour?: string | null; make?: string | null; model?: string | null; plateNumber?: string | null };
type Driver = { displayName?: string; photoUrl?: string | null; vehicle?: Vehicle | null } | null;
type DriverLocation = { latitude: number; longitude: number; updatedAt?: string | null } | null;
const vehicleText = (v?: Vehicle | null) => [v?.colour, v?.make, v?.model].filter(Boolean).join(" ");
const mapsLink = (l: { latitude: number; longitude: number }) => `https://www.google.com/maps/search/?api=1&query=${l.latitude},${l.longitude}`;

function useToken() {
  const p = useParams<{ token: string }>();
  return typeof p.token === "string" ? p.token : "";
}

function usePoll<T>(path: string, live: boolean, every = 6000) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean; at: number }>({ data: null, error: null, loading: true, at: 0 });
  const load = useCallback(async () => {
    const r = await fetchPublic<T>(path);
    setState((s) => ({ data: r.data ?? s.data, error: r.data ? null : r.error, loading: false, at: Date.now() }));
  }, [path]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- first load
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(() => void load(), every);
    return () => window.clearInterval(t);
  }, [live, load, every]);
  return { ...state, reload: load };
}

function DriverBlock({ driver, location, eta, at }: { driver: Driver; location: DriverLocation; eta?: number | null; at: number }) {
  const f = freshness(location?.updatedAt ?? null, at || undefined);
  if (!driver) return <p className="text-sm text-muted">We&apos;re finding a driver. This page updates on its own.</p>;
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {driver.photoUrl ? <img src={driver.photoUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : (driver.displayName ?? "D").slice(0, 1)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{driver.displayName ?? "Your driver"}</p>
          <p className="truncate text-sm text-muted">{[vehicleText(driver.vehicle), driver.vehicle?.plateNumber].filter(Boolean).join(" · ")}</p>
        </div>
        {location && <Badge tone={f.live ? "green" : "amber"}>{f.text}</Badge>}
      </div>
      {eta ? <p className="mt-3 text-sm">About <strong>{eta} min</strong> away.</p> : null}
      {location && <a href={mapsLink(location)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><MapPin className="h-4 w-4" />See the {f.live ? "current" : "last known"} location on a map</a>}
    </div>
  );
}

// ——— Passenger link (ride booked for someone) and web safety handoff (PT-020 / PT-021) ———

type PassengerLink = {
  role: "passenger" | "handoff";
  reference?: string | null;
  kind: "ride" | "delivery";
  status: string;
  statusLabel?: string;
  rider?: { firstName?: string | null };
  driver: Driver;
  pickup?: { address?: string | null };
  dropoff?: { address?: string | null };
  driverLocation: DriverLocation;
  etaMinutes?: number | null;
  completedAt?: string | null;
  expiresAt?: string | null;
  payment?: { collectsPayment?: boolean };
  opened?: { confirmed?: boolean };
  matchCheck?: { required?: boolean; done?: boolean };
  pin?: { available?: boolean };
  sos?: { available?: boolean };
};
const over = (s?: string) => ["completed", "cancelled", "no_driver_found"].includes(s ?? "");

export function PassengerPage() {
  const token = useToken();
  const [live, setLive] = useState(true);
  const r = usePoll<PassengerLink>(`/public/passenger/${token}`, live);
  const d = r.data;
  const opened = useRef(false);
  const [pin, setPin] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [sosSent, setSosSent] = useState(false);

  // A safety handoff only counts as confirmed once the link is actually opened.
  useEffect(() => {
    if (!d || opened.current) return;
    opened.current = true;
    void postPublic(`/public/passenger/${token}/opened`);
  }, [d, token]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- stop polling when the trip is over
  useEffect(() => { if (d && over(d.status)) setLive(false); }, [d]);

  async function confirmMatch(matches: boolean) {
    setBusy(true); setNote(null);
    const res = await postPublic<{ matched?: boolean; canRevealPin?: boolean; cancelled?: boolean }>(`/public/passenger/${token}/match-check`, matches ? { matches: true } : { matches: false, reasonCode: "driver_or_vehicle_mismatch" });
    if (res.error) { setNote(res.error); setBusy(false); return; }
    if (!matches) { setMismatch(true); setBusy(false); void r.reload(); return; }
    if (res.data?.canRevealPin === false) { setNote("Thanks. Your PIN will show here in a moment."); setBusy(false); void r.reload(); return; }
    const p = await fetchPublic<{ pin?: string; code?: string }>(`/public/passenger/${token}/pin`);
    setPin(p.data?.pin ?? p.data?.code ?? null);
    if (p.error) setNote(p.error);
    setBusy(false);
    void r.reload();
  }

  async function sendSos() {
    setBusy(true);
    const location = await new Promise<{ latitude: number; longitude: number } | null>((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition((p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }), () => resolve(null), { timeout: 5000 });
    });
    const res = await postPublic(`/public/passenger/${token}/sos`, location ? { location } : {});
    setBusy(false); setSosOpen(false);
    if (res.error) setNote(res.error); else setSosSent(true);
  }

  const atPickup = d?.status === "driver_arrived";
  const matchDone = d?.matchCheck?.done || Boolean(pin);
  return (
    <LinkFrame>
      {r.loading ? <Loading label="Opening your trip" /> : !d ? <ErrorNote error={r.error ?? "This link isn't valid."} /> : (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-muted">{d.reference}{d.role === "passenger" && d.rider?.firstName ? ` · Booked for you by ${d.rider.firstName}` : ""}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{d.statusLabel ?? d.status.replace(/_/g, " ")}</h1>
          </div>

          {!over(d.status) && <Panel><DriverBlock driver={d.driver} location={d.driverLocation} eta={d.etaMinutes} at={r.at} /></Panel>}

          {atPickup && !mismatch && !matchDone && (
            <Panel title="Match Check">
              <p className="text-sm text-muted">Before you get in, check the person and the car match what you see here: the driver&apos;s name and photo, the vehicle and the plate <strong className="text-ink">{d.driver?.vehicle?.plateNumber ?? ""}</strong>.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => void confirmMatch(true)} busy={busy}><Check className="h-4 w-4" />Yes, it matches</Button>
                <Button variant="danger" onClick={() => void confirmMatch(false)} disabled={busy}>Something doesn&apos;t match</Button>
              </div>
            </Panel>
          )}
          {mismatch && (
            <div className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-950"><AlertTriangle className="h-5 w-5 shrink-0" /><p><strong>Don&apos;t get in and don&apos;t share a PIN.</strong> Move somewhere safe. We&apos;ve recorded the mismatch. For immediate danger, call local emergency services.</p></div>
          )}
          {matchDone && !over(d.status) && d.status !== "in_progress" && (
            <Panel title="Your Trip PIN">
              {pin ? (
                <>
                  <p className="text-sm text-muted">Tell this PIN to the driver you just checked. They enter it to start the trip.</p>
                  <p className="mt-3 flex items-center gap-3 text-4xl font-extrabold tracking-[0.4em]"><KeyRound className="h-7 w-7 text-brand-600" />{pin}</p>
                </>
              ) : (
                <Button onClick={async () => { const p = await fetchPublic<{ pin?: string; code?: string }>(`/public/passenger/${token}/pin`); setPin(p.data?.pin ?? p.data?.code ?? null); if (p.error) setNote(p.error); }}>Show my PIN</Button>
              )}
            </Panel>
          )}
          {note && <ErrorNote error={note} />}

          <Panel>
            <dl className="space-y-3 text-sm">
              <div><dt className="text-xs font-semibold text-muted">Pickup</dt><dd>{d.pickup?.address ?? "—"}</dd></div>
              <div><dt className="text-xs font-semibold text-muted">Drop-off</dt><dd>{d.dropoff?.address ?? "—"}</dd></div>
            </dl>
            {d.role === "passenger" && <p className="mt-3 text-xs text-muted">{d.payment?.collectsPayment ? "This is a cash ride: pay the driver the fare shown at the end of the trip." : "This ride is already paid for. Don't pay the driver."}</p>}
          </Panel>

          {!over(d.status) && d.sos?.available !== false && (
            sosSent ? (
              <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-900"><strong>SOS sent.</strong> Sanga Ride&apos;s safety team has been alerted. For immediate danger, call 112 in Nigeria or 911 in the US.</div>
            ) : (
              <Button variant="danger" onClick={() => setSosOpen(true)}><ShieldAlert className="h-4 w-4" />SOS</Button>
            )
          )}
          <Dialog open={sosOpen} onClose={() => setSosOpen(false)} title="Send SOS?">
            <p className="text-sm text-muted">This alerts Sanga Ride&apos;s safety team with this trip and your location. For immediate danger, call 112 (Nigeria) or 911 (US) first.</p>
            <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setSosOpen(false)}>Not now</Button><Button variant="danger" busy={busy} onClick={() => void sendSos()}>Send SOS</Button></div>
          </Dialog>
          <p className="text-xs text-muted">You don&apos;t need the Sanga Ride app. This page refreshes every few seconds; an old update is not a live location.</p>
        </div>
      )}
    </LinkFrame>
  );
}

// ——— Delivery recipient link (PT-011 to PT-014) ———

type DeliveryLink = {
  reference?: string | null;
  status: string;
  statusLabel?: string;
  sender?: { name?: string | null };
  tier?: { label?: string; etaLabel?: string };
  etaMinutes?: number | null;
  driver: Driver;
  driverLocation: DriverLocation;
  dropoff?: { address?: string | null };
  instructions?: string | null;
  canAddInstructions?: boolean;
  recipientVerification?: { method?: string; alsoAccepts?: string; required?: boolean; verified?: boolean };
  proofOfDelivery?: { photoAvailable?: boolean; deliveredAt?: string | null } | null;
  expiresAt?: string | null;
};
const deliveryOver = (s?: string) => ["delivered", "returned", "failed"].includes(s ?? "");

export function DeliveryPage() {
  const token = useToken();
  const [live, setLive] = useState(true);
  const r = usePoll<DeliveryLink>(`/public/deliveries/${token}`, live, 8000);
  const d = r.data;
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- stop polling when the delivery is over
  useEffect(() => { if (d && deliveryOver(d.status)) setLive(false); }, [d]);

  return (
    <LinkFrame>
      {r.loading ? <Loading label="Opening your delivery" /> : !d ? <ErrorNote error={r.error ?? "This link isn't valid."} /> : (
        <div className="space-y-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-muted"><Package className="h-4 w-4" />{d.reference}{d.sender?.name ? ` · From ${d.sender.name}` : ""}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{d.statusLabel ?? d.status.replace(/_/g, " ")}</h1>
            {d.tier?.label && <p className="mt-1 text-sm text-muted">{d.tier.label}{d.tier.etaLabel ? ` · ${d.tier.etaLabel}` : ""}</p>}
          </div>

          {!deliveryOver(d.status) && <Panel><DriverBlock driver={d.driver} location={d.driverLocation} eta={d.etaMinutes} at={r.at} /></Panel>}

          {d.recipientVerification && (d.recipientVerification.required || d.recipientVerification.method === "code") && !d.recipientVerification.verified && !deliveryOver(d.status) && (
            <Panel title="Hand-over">
              {d.recipientVerification.method === "code" ? (
                code ? (
                  <><p className="text-sm text-muted">{d.recipientVerification.required ? "Read this code to the driver when they hand you the package." : `If the driver asks, read them this code${d.recipientVerification.alsoAccepts === "name" ? ", or give your name" : ""}.`}</p><p className="mt-3 text-4xl font-extrabold tracking-[0.4em]">{code}</p></>
                ) : (
                  <Button onClick={async () => { const c = await fetchPublic<{ code?: string }>(`/public/deliveries/${token}/code`); setCode(c.data?.code ?? null); if (c.error) setError(c.error); }}>Show hand-over code</Button>
                )
              ) : (
                <p className="text-sm text-muted">The driver will confirm your name when they hand you the package{d.recipientVerification.alsoAccepts ? ` (or ${d.recipientVerification.alsoAccepts})` : ""}.</p>
              )}
            </Panel>
          )}

          <Panel title="Drop-off">
            <p className="text-sm">{d.dropoff?.address ?? "—"}</p>
            {d.instructions && <p className="mt-3 rounded-xl bg-surface p-3 text-sm">Note for the driver: {d.instructions}</p>}
            {d.canAddInstructions && !saved && (
              <form className="mt-4 space-y-3" onSubmit={async (e) => {
                e.preventDefault(); setBusy(true); setError(null);
                const res = await postPublic(`/public/deliveries/${token}/instructions`, { note: note.trim() });
                setBusy(false);
                if (res.error) setError(res.error); else { setSaved(true); void r.reload(); }
              }}>
                <Field label="Add a note for the driver" hint="For example a gate code or &quot;leave with reception&quot;."><input maxLength={280} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} /></Field>
                <Button type="submit" small busy={busy} disabled={!note.trim()}>Save note</Button>
              </form>
            )}
          </Panel>

          {d.status === "delivered" && (
            <Panel title="Delivered">
              <p className="text-sm text-muted">{d.proofOfDelivery?.deliveredAt ? `Handed over ${new Date(d.proofOfDelivery.deliveredAt).toLocaleString()}.` : "The package has been handed over."}</p>
              {d.proofOfDelivery?.photoAvailable && <p className="mt-2 text-xs text-muted">The driver took a photo at hand-over. The sender can see it in the app.</p>}
            </Panel>
          )}
          {error && <ErrorNote error={error} />}
          <p className="text-xs text-muted">Sanga Ride never asks you to pay for the contents of a package. If anyone asks, report it to support@sangaride.com.</p>
        </div>
      )}
    </LinkFrame>
  );
}

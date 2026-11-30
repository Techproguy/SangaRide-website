"use client";

import { AlertTriangle, Car, MapPin, Package, ShieldAlert } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, ErrorNote, Field, Loading, Panel, inputClass } from "@/components/app-ui/ui";
import { dateTime, money } from "@/lib/business-portal/format";
import { fetchPublic, freshness, LinkFrame } from "./Frame";

type Loc = { latitude?: number; longitude?: number; lat?: number; lng?: number; address?: string; updatedAt?: string; at?: string; recordedAt?: string };
const coords = (l?: Loc | null) => {
  const lat = l?.latitude ?? l?.lat;
  const lng = l?.longitude ?? l?.lng;
  return typeof lat === "number" && typeof lng === "number" ? { lat, lng } : null;
};
const mapsLink = (c: { lat: number; lng: number }) => `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`;
const marketOf = (currency?: string) => (currency === "USD" ? "US" : "NG") as "NG" | "US";

function useToken() {
  const p = useParams<{ token: string }>();
  return typeof p.token === "string" ? p.token : "";
}

/** Polls a public link while it's live. */
function usePublic<T>(path: string, everyMs: number | null) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean; at: number }>({ data: null, error: null, loading: true, at: 0 });
  const load = useCallback(async () => {
    const r = await fetchPublic<T>(path);
    setState((s) => ({ data: r.data ?? s.data, error: r.data ? null : r.error, loading: false, at: Date.now() }));
  }, [path]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- first load
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!everyMs) return;
    const t = window.setInterval(() => void load(), everyMs);
    return () => window.clearInterval(t);
  }, [everyMs, load]);
  return { ...state, reload: load };
}

// ——— Shared receipt (/r/receipts/[token]) ———

type PublicReceipt = { reference?: string; kind?: string; rideClass?: { name?: string }; status?: string; statusLabel?: string; title?: string; pickup?: Loc; dropoff?: Loc; distanceDisplay?: string; durationDisplay?: string; lines?: { code: string; label: string; amount: number }[]; adjustments?: { label: string; amount: number }[]; totalPaid?: number; currency?: string; payment?: { display?: string; method?: string; paidAt?: string }; completedAt?: string; driver?: { name?: string; displayName?: string }; vehicle?: { plateNumber?: string } };

export function ReceiptPage() {
  const token = useToken();
  const r = usePublic<PublicReceipt>(`/r/receipts/${token}`, null);
  const d = r.data;
  const market = marketOf(d?.currency);
  return (
    <LinkFrame>
      {r.loading ? <Loading label="Opening receipt" /> : !d ? <ErrorNote error={r.error ?? "This link isn't valid."} /> : (
        <article className="rounded-[1.5rem] bg-white p-6 shadow-card sm:p-8">
          <p className="text-sm font-semibold text-muted">{d.reference}{d.rideClass?.name ? ` · ${d.rideClass.name}` : ""}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{d.title ?? "Trip receipt"}</h1>
          {d.completedAt && <p className="mt-1 text-sm text-muted">{dateTime(d.completedAt, market)}</p>}
          <dl className="mt-6 space-y-3 text-sm">
            <div><dt className="text-xs font-semibold text-muted">From</dt><dd>{d.pickup?.address ?? "—"}</dd></div>
            <div><dt className="text-xs font-semibold text-muted">To</dt><dd>{d.dropoff?.address ?? "—"}</dd></div>
            {(d.distanceDisplay || d.durationDisplay) && <div><dt className="text-xs font-semibold text-muted">Trip</dt><dd>{[d.distanceDisplay, d.durationDisplay].filter(Boolean).join(" · ")}</dd></div>}
          </dl>
          <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-sm">
            {(d.lines ?? []).map((l) => <div key={l.code + l.label} className="flex justify-between gap-3"><span className="text-muted">{l.label}</span><span>{money(l.amount, market, d.currency)}</span></div>)}
            {(d.adjustments ?? []).map((l) => <div key={l.label} className="flex justify-between gap-3"><span className="text-muted">{l.label}</span><span>{money(l.amount, market, d.currency)}</span></div>)}
            <div className="flex justify-between gap-3 border-t border-slate-100 pt-2 text-base font-bold"><span>Total paid</span><span>{money(d.totalPaid ?? null, market, d.currency)}</span></div>
            {d.payment?.display && <p className="text-xs text-muted">{d.payment.display}</p>}
          </div>
          <div className="mt-6"><Button variant="secondary" onClick={() => window.print()}>Print or save as PDF</Button></div>
        </article>
      )}
    </LinkFrame>
  );
}

// ——— Shared live trip (/t/[token]) ———

type PublicTrip = { reference?: string; ref?: string; kind?: string; status?: string; statusLabel?: string; rider?: { firstName?: string; name?: string }; passenger?: { firstName?: string; name?: string }; driver?: { displayName?: string; firstName?: string; photoUrl?: string; vehicle?: { make?: string; model?: string; colour?: string; plateNumber?: string } }; vehicle?: { make?: string; model?: string; colour?: string; plateNumber?: string }; pickup?: Loc; dropoff?: Loc; driverLocation?: Loc; location?: Loc; lastLocation?: Loc; etaMin?: number; eta?: { minutes?: number }; updatedAt?: string; expiresAt?: string; active?: boolean };
const finished = (s?: string) => ["completed", "cancelled", "ended", "expired"].includes(s ?? "");

export function TripPage() {
  const token = useToken();
  const [live, setLive] = useState(true);
  const r = usePublic<PublicTrip>(`/public/trips/${token}`, live ? 10_000 : null);
  const d = r.data;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- stop polling once the trip is over
  useEffect(() => { if (d && finished(d.status)) setLive(false); }, [d]);
  const loc = d?.driverLocation ?? d?.location ?? d?.lastLocation ?? null;
  const c = coords(loc);
  const f = freshness(loc?.updatedAt ?? loc?.at ?? loc?.recordedAt ?? d?.updatedAt ?? null, r.at || undefined);
  const vehicle = d?.driver?.vehicle ?? d?.vehicle;
  const who = d?.passenger?.firstName ?? d?.passenger?.name ?? d?.rider?.firstName ?? d?.rider?.name;
  return (
    <LinkFrame>
      {r.loading ? <Loading label="Opening trip" /> : !d ? <ErrorNote error={r.error ?? "This link isn't valid."} /> : (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-muted">{d.reference ?? d.ref}{who ? ` · ${who}'s ${d.kind === "delivery" ? "delivery" : "trip"}` : ""}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{d.statusLabel ?? (d.status ? d.status.replace(/_/g, " ") : "Trip")}</h1>
          </div>
          <Panel>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm font-semibold">{d.kind === "delivery" ? <Package className="h-4 w-4 text-brand-600" /> : <Car className="h-4 w-4 text-brand-600" />}{d.driver?.displayName ?? d.driver?.firstName ?? "Driver"}</span>
              {!finished(d.status) && <Badge tone={f.live ? "green" : "amber"}>{f.text}</Badge>}
            </div>
            {vehicle && <p className="mt-2 text-sm text-muted">{[vehicle.colour, vehicle.make, vehicle.model].filter(Boolean).join(" ")}{vehicle.plateNumber ? ` · ${vehicle.plateNumber}` : ""}</p>}
            {(d.etaMin ?? d.eta?.minutes) && !finished(d.status) ? <p className="mt-2 text-sm">About <strong>{d.etaMin ?? d.eta?.minutes} min</strong> away.</p> : null}
            {c && !finished(d.status) && <a href={mapsLink(c)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><MapPin className="h-4 w-4" />See the {f.live ? "current" : "last known"} location on a map</a>}
          </Panel>
          <Panel>
            <dl className="space-y-3 text-sm">
              <div><dt className="text-xs font-semibold text-muted">Pickup</dt><dd>{d.pickup?.address ?? "—"}</dd></div>
              <div><dt className="text-xs font-semibold text-muted">Drop-off</dt><dd>{d.dropoff?.address ?? "—"}</dd></div>
            </dl>
          </Panel>
          <p className="text-xs text-muted">{finished(d.status) ? "This trip has ended, so live details are no longer shown." : "This page refreshes every few seconds. A weak connection can delay updates; an old update is not a live location."} If you think someone is in danger, call local emergency services: 112 in Nigeria, 911 in the US.</p>
        </div>
      )}
    </LinkFrame>
  );
}

// ——— Active SOS for emergency contacts (/sos/[token]) ———

type PublicSos = { status?: string; statusLabel?: string; startedAt?: string; createdAt?: string; endedAt?: string | null; person?: { firstName?: string; name?: string; phone?: string }; user?: { firstName?: string; name?: string; phoneMasked?: string }; location?: Loc; lastLocation?: Loc; ride?: { reference?: string; driver?: { displayName?: string; vehicle?: { plateNumber?: string; make?: string; model?: string; colour?: string } }; vehicle?: { plateNumber?: string; make?: string; model?: string; colour?: string } | null; pickup?: Loc; dropoff?: Loc | null } | null; emergencyNumber?: string };

export function SosPage() {
  const token = useToken();
  const [live, setLive] = useState(true);
  const r = usePublic<PublicSos>(`/track/sos/${token}`, live ? 8_000 : null);
  const d = r.data;
  const over = d && ["ended", "cancelled", "resolved", "expired"].includes(d.status ?? "");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- stop polling once the SOS is over
  useEffect(() => { if (over) setLive(false); }, [over]);
  const loc = d?.location ?? d?.lastLocation ?? null;
  const c = coords(loc);
  const f = freshness(loc?.updatedAt ?? loc?.at ?? loc?.recordedAt ?? null, r.at || undefined);
  const name = d?.person?.firstName ?? d?.person?.name ?? d?.user?.firstName ?? d?.user?.name ?? "Someone";
  const v = d?.ride?.vehicle ?? d?.ride?.driver?.vehicle;
  const emergency = d?.emergencyNumber ?? "112 (Nigeria) or 911 (US)";
  return (
    <LinkFrame>
      {r.loading ? <Loading label="Opening alert" /> : !d ? <ErrorNote error={r.error ?? "This link isn't valid."} /> : (
        <div className="space-y-4">
          <div className={`rounded-[1.5rem] p-6 ${over ? "bg-white" : "bg-red-600 text-white"}`}>
            <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide"><ShieldAlert className="h-5 w-5" />{over ? "SOS ended" : "SOS alert"}</p>
            <h1 className="mt-2 text-2xl font-extrabold">{over ? `${name}'s SOS has ended.` : `${name} has asked for help.`}</h1>
            {!over && <p className="mt-2 text-sm text-white/90">Sanga Ride&apos;s safety team has been alerted. If you believe {name} is in immediate danger, call {emergency}.</p>}
          </div>
          {!over && (
            <Panel title="Location">
              <Badge tone={f.live ? "green" : "amber"}>{f.text}</Badge>
              {c ? <a href={mapsLink(c)} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><MapPin className="h-4 w-4" />Open the {f.live ? "current" : "last known"} location in a map</a> : <p className="mt-3 text-sm text-muted">No location has been shared yet.</p>}
              {loc?.address && <p className="mt-2 text-sm text-muted">{loc.address}</p>}
            </Panel>
          )}
          {d.ride && (
            <Panel title="Trip">
              {d.ride.driver && <p className="text-sm"><strong>{d.ride.driver.displayName ?? "Driver"}</strong>{v ? ` · ${[v.colour, v.make, v.model].filter(Boolean).join(" ")} ${v.plateNumber ?? ""}` : ""}</p>}
              <p className="mt-2 text-sm text-muted">{[d.ride.pickup?.address, d.ride.dropoff?.address].filter(Boolean).join(" → ")}</p>
            </Panel>
          )}
          <p className="flex items-start gap-2 text-xs text-muted"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />This page can&apos;t contact emergency services for you. It updates every few seconds; an old update is not a live location.</p>
        </div>
      )}
    </LinkFrame>
  );
}

// ——— Tracking link or code entry (/track) ———

export function TrackEntry() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  async function open(e: React.FormEvent) {
    e.preventDefault();
    const v = value.trim();
    const link = v.match(/\/(t|d|p|sos)\/([A-Za-z0-9_-]{8,128})/);
    if (link) { router.push(`/${link[1]}/${link[2]}`); return; }
    // A delivery reference (e.g. SR-12345678): the API resolves it to the recipient page.
    if (/^[A-Za-z0-9_-]{4,40}$/.test(v)) {
      const r = await fetchPublic<{ url?: string; token?: string; path?: string }>(`/public/track/${encodeURIComponent(v)}`);
      const target = r.data?.token ? `/d/${r.data.token}` : r.data?.path ?? (r.data?.url ? new URL(r.data.url).pathname : null);
      if (target) { router.push(target); return; }
      setError(r.error ?? "We couldn't find that reference.");
      return;
    }
    setError("Paste the link or reference you were sent.");
  }
  return (
    <LinkFrame>
      <h1 className="text-2xl font-extrabold tracking-tight">Track a trip or delivery</h1>
      <p className="mt-2 text-sm text-muted">Paste the tracking link or code someone shared with you. You don&apos;t need an account.</p>
      <form onSubmit={open} className="mt-6 space-y-4 rounded-[1.5rem] bg-white p-6 shadow-card">
        <Field label="Tracking link or delivery reference" error={error}><input value={value} onChange={(e) => { setValue(e.target.value); setError(null); }} className={inputClass} /></Field>
        <Button type="submit" disabled={!value.trim()}>Track</Button>
      </form>
      <p className="mt-6 text-xs text-muted">Receiving a package? You get a text with your own link; you can also enter the delivery reference the sender gave you.</p>
    </LinkFrame>
  );
}

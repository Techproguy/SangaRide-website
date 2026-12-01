"use client";

import { Clock3, Home, MapPin, Plane, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { request } from "@/lib/web-session/client";
import { Button, Field, inputClass } from "./ui";

export type Place = { id: string; name: string; address: string; latitude: number; longitude: number };

type Airport = { id: string; iata: string; name: string; city: string; coordinates: { lat: number; lng: number } };

/**
 * Pick a place: address search (server-side Google Places when a key is set), plus the signed-in
 * user's saved and recent places and the launch-city airports, fetched through `proxyBase`.
 */
export function PlacePicker({ label, value, onChange, market, proxyBase, initialQuery = "", shortcuts: showShortcuts = true }: {
  label: string;
  value: Place | null;
  onChange: (p: Place | null) => void;
  market: "NG" | "US";
  proxyBase: string;
  initialQuery?: string;
  /** Saved places, recent trips and airports need an account; off for signed-out visitors. */
  shortcuts?: boolean;
}) {
  const [q, setQ] = useState(initialQuery);
  const [results, setResults] = useState<Place[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [shortcuts, setShortcuts] = useState<{ saved: Place[]; recent: Place[]; airports: Airport[] }>({ saved: [], recent: [], airports: [] });
  const searching = q.trim().length >= 3;

  useEffect(() => {
    if (!showShortcuts) return;
    let live = true;
    Promise.all([
      request<Place[]>(`${proxyBase}/places`).catch(() => []),
      request<Place[]>(`${proxyBase}/places/recent`).catch(() => []),
      request<{ airports: Airport[] }>(`${proxyBase}/airports`).then((a) => a.airports).catch(() => []),
    ]).then(([saved, recent, airports]) => live && setShortcuts({
      saved: Array.isArray(saved) ? saved : [],
      recent: (Array.isArray(recent) ? recent : []).slice(0, 4),
      airports: airports.filter((a) => ["LOS", "ABV", "IBA"].includes(a.iata)),
    }));
    return () => { live = false; };
  }, [proxyBase, showShortcuts]);

  useEffect(() => {
    if (!searching) return;
    const t = window.setTimeout(() => {
      request<{ places: Place[] }>(`/api/places?q=${encodeURIComponent(q)}&region=${market}`)
        .then((r) => { setResults(r.places); setNote(null); })
        .catch((e: Error) => { setResults([]); setNote(e.message.includes("set up") ? "Address search isn't switched on yet. Choose a saved place, a recent trip or an airport." : e.message); });
    }, 300);
    return () => window.clearTimeout(t);
  }, [q, market, searching]);

  if (value) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-muted">{label}</p><p className="truncate text-sm font-semibold">{value.name}</p><p className="truncate text-xs text-muted">{value.address}</p></div>
        <Button small variant="ghost" onClick={() => onChange(null)}>Change</Button>
      </div>
    );
  }

  const chip = "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold hover:border-brand-400";
  return (
    <div>
      <Field label={label}>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search an address or place" className={`${inputClass} pl-9`} />
        </div>
      </Field>
      {searching && results.length > 0 && (
        <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {results.map((p) => <li key={p.id}><button type="button" onClick={() => onChange(p)} className="block min-h-11 w-full px-3 py-2 text-left hover:bg-surface"><span className="block text-sm font-semibold">{p.name}</span><span className="block text-xs text-muted">{p.address}</span></button></li>)}
        </ul>
      )}
      {searching && note && <p className="mt-2 text-xs text-muted">{note}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {shortcuts.saved.map((p) => <button key={`s-${p.id}`} type="button" className={chip} onClick={() => onChange(p)}><Home className="h-3.5 w-3.5" />{p.name}</button>)}
        {shortcuts.recent.map((p, i) => <button key={`r-${p.id}-${i}`} type="button" className={chip} onClick={() => onChange(p)}><Clock3 className="h-3.5 w-3.5" /><span className="max-w-[10rem] truncate">{p.name}</span></button>)}
        {shortcuts.airports.map((a) => (
          <button key={a.id} type="button" className={chip} onClick={() => onChange({ id: a.id, name: `${a.name} (${a.iata})`, address: a.city, latitude: a.coordinates.lat, longitude: a.coordinates.lng })}>
            <Plane className="h-3.5 w-3.5" />{a.iata}
          </button>
        ))}
      </div>
    </div>
  );
}

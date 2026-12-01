"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, auth, fleets, type Fleet } from "@/lib/fleet-live/api";

type Status = "loading" | "signed_out" | "no_fleet" | "ready" | "error";
type State = {
  status: Status;
  error: string | null;
  me: { firstName: string; lastName: string; phone: string } | null;
  fleets: Fleet[];
  fleet: Fleet | null;
  market: "NG" | "US";
  select: (id: string) => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<State | null>(null);
export const useFleetPortal = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useFleetPortal outside FleetProvider");
  return c;
};
export const useFleet = () => useFleetPortal().fleet!;
const key = "sanga-fleet-selected";

export function FleetProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<State["me"]>(null);
  const [list, setList] = useState<Fleet[]>([]);
  const [fleet, setFleet] = useState<Fleet | null>(null);

  const load = useCallback(async (prefer?: string | null) => {
    try {
      setMe(await auth.session());
      const mine = await fleets.mine();
      setList(mine);
      if (!mine.length) { setFleet(null); setStatus("no_fleet"); return; }
      let remembered: string | null = null;
      try { remembered = window.localStorage.getItem(key); } catch {}
      const id = [prefer, remembered].find((x) => x && mine.some((f) => f.id === x)) ?? mine[0].id;
      setFleet(await fleets.get(id));
      setStatus("ready");
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { setStatus("signed_out"); return; }
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStatus("error");
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial session load
  useEffect(() => { void load(); }, [load]);

  const value = useMemo<State>(() => ({
    status, error, me, fleets: list, fleet,
    market: fleet?.market === "US" ? "US" : "NG",
    select: (id) => { try { window.localStorage.setItem(key, id); } catch {} setStatus("loading"); void load(id); },
    refresh: () => load(fleet?.id),
    signOut: async () => { await auth.logout().catch(() => null); try { window.localStorage.removeItem(key); } catch {} setStatus("signed_out"); },
  }), [status, error, me, list, fleet, load]);

  return <Ctx value={value}>{children}</Ctx>;
}

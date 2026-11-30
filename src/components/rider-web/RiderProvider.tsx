"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, auth, rider, type Me, type MeState } from "@/lib/rider-web/api";

type Status = "loading" | "signed_out" | "ready" | "error";
type RiderState = {
  status: Status;
  error: string | null;
  me: Me | null;
  market: "NG" | "US";
  state: MeState | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<RiderState | null>(null);
export const useRider = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useRider outside RiderProvider");
  return c;
};

export function RiderProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<MeState | null>(null);

  const load = useCallback(async () => {
    try {
      const user = await auth.session();
      setMe(user);
      setState(await rider.state().catch(() => null));
      setStatus("ready");
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { setMe(null); setStatus("signed_out"); return; }
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStatus("error");
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial session load after hydration
  useEffect(() => { void load(); }, [load]);

  const value = useMemo<RiderState>(() => ({
    status, error, me, state,
    market: me?.country === "US" ? "US" : "NG",
    refresh: load,
    signOut: async () => { await auth.logout().catch(() => null); setMe(null); setState(null); setStatus("signed_out"); },
  }), [status, error, me, state, load]);

  return <Ctx value={value}>{children}</Ctx>;
}

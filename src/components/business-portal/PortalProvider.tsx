"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, auth, groups, type GroupDetail, type GroupSummary, type Me, type PendingInvite } from "@/lib/business-portal/api";
import { marketOf, type Market } from "@/lib/business-portal/format";
import { portalHref } from "./ui";

type Status = "loading" | "signed_out" | "no_business" | "ready" | "error";

type PortalState = {
  status: Status;
  error: string | null;
  me: Me | null;
  market: Market;
  businesses: GroupSummary[];
  invites: PendingInvite[];
  business: GroupDetail | null;
  selectBusiness: (id: string) => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const PortalContext = createContext<PortalState | null>(null);
export const usePortal = () => {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal outside PortalProvider");
  return ctx;
};
/** The selected business; only call inside screens that render when status is "ready". */
export const useBusiness = () => usePortal().business!;

const storageKey = "sanga-business-selected";

export function PortalProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [businesses, setBusinesses] = useState<GroupSummary[]>([]);
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [business, setBusiness] = useState<GroupDetail | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async (preferId?: string | null) => {
    try {
      const user = await auth.session();
      setMe(user);
      const list = await groups.list();
      const mine = list.groups.filter((g) => g.kind === "business");
      setBusinesses(mine);
      setInvites(list.invites ?? []);
      if (!mine.length) {
        setBusiness(null);
        setStatus("no_business");
        return;
      }
      let remembered: string | null = null;
      try { remembered = window.localStorage.getItem(storageKey); } catch {}
      const id = [preferId, remembered].find((x) => x && mine.some((g) => g.id === x)) ?? mine[0].id;
      setSelected(id);
      setBusiness(await groups.get(id));
      setStatus("ready");
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setStatus("signed_out");
        return;
      }
      if (e instanceof ApiError && e.status === 403) {
        setError("This account can't use Sanga for Business. Sign in with the phone number you use in the Sanga Ride rider app.");
        setStatus("error");
        return;
      }
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStatus("error");
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial session load after hydration
  useEffect(() => { void load(); }, [load]);

  const value = useMemo<PortalState>(() => ({
    status,
    error,
    me,
    market: marketOf(me?.country),
    businesses,
    invites,
    business,
    selectBusiness: (id) => {
      try { window.localStorage.setItem(storageKey, id); } catch {}
      setStatus("loading");
      void load(id);
    },
    refresh: () => load(selected),
    signOut: async () => {
      await auth.logout().catch(() => null);
      try { window.localStorage.removeItem(storageKey); } catch {}
      setStatus("signed_out");
      router.push(portalHref("sign-in"));
    },
  }), [status, error, me, businesses, invites, business, load, selected, router]);

  return <PortalContext value={value}>{children}</PortalContext>;
}

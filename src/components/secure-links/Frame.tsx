import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/icons";

/** Minimal frame for secure links: someone opening a link may not use Sanga at all. */
export function LinkFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center px-4"><Link href="/" aria-label="Sanga Ride home"><Logo /></Link></div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">{children}</main>
      <footer className="mx-auto max-w-2xl px-4 pb-10 text-xs text-muted">
        This page was shared with you through Sanga Ride. It shows only what&apos;s needed and stops working when the link expires. <Link href="/legal/website-privacy" className="font-semibold text-brand-700 hover:underline">Privacy</Link>
      </footer>
    </div>
  );
}

export async function postPublic<T>(path: string, body: unknown = {}): Promise<{ data: T | null; error: string | null; status: number; code?: string }> {
  try {
    const res = await fetch(`/api/public${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
    const out = await res.json().catch(() => null);
    if (!res.ok || out?.success === false) return { data: null, status: res.status, code: out?.code, error: out?.message ?? "That didn't work. Try again." };
    return { data: (out?.data ?? out) as T, error: null, status: res.status };
  } catch {
    return { data: null, status: 0, error: "We couldn't reach Sanga Ride. Check your connection." };
  }
}

export async function fetchPublic<T>(path: string): Promise<{ data: T | null; error: string | null; status: number }> {
  try {
    const res = await fetch(`/api/public${path}`, { cache: "no-store" });
    const body = await res.json().catch(() => null);
    if (!res.ok || body?.success === false) return { data: null, status: res.status, error: res.status === 404 || res.status === 410 ? "This link has expired or isn't valid." : body?.message ?? "This link can't be opened right now." };
    return { data: (body?.data ?? body) as T, error: null, status: res.status };
  } catch {
    return { data: null, status: 0, error: "We couldn't reach Sanga Ride. Check your connection." };
  }
}

/** "Live" only if the last update is recent; otherwise say how old it is (never pretend stale data is live). */
export function freshness(iso?: string | null, now = Date.now()) {
  if (!iso) return { live: false, text: "No location update yet" };
  const age = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (age <= 60) return { live: true, text: "Live" };
  const mins = Math.round(age / 60);
  return { live: false, text: mins < 60 ? `Last update ${mins} min ago` : `Last update ${Math.round(mins / 60)} h ago` };
}

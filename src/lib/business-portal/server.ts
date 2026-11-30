// Server-only: imported by app/api/business route handlers, never by client components.
import { cookies } from "next/headers";

// Server-side half of the Business portal. The browser never sees the API tokens: they live in
// httpOnly cookies scoped to /api/business, and every API call goes through the allowlisted proxy
// in app/api/business/proxy. This also avoids the API's CORS list, which doesn't include the website.

export const API_BASE = (process.env.SANGA_API_BASE ?? "https://api-staging.sangaride.com").replace(/\/$/, "");

const ACCESS = "sr_biz_at";
const REFRESH = "sr_biz_rt";
const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/api/business",
};

export type Tokens = { accessToken: string; refreshToken: string; expiresIn?: number; refreshExpiresIn?: number };

export async function saveTokens(tokens: Tokens) {
  const jar = await cookies();
  jar.set(ACCESS, tokens.accessToken, { ...cookieBase, maxAge: tokens.expiresIn ?? 60 * 15 });
  jar.set(REFRESH, tokens.refreshToken, { ...cookieBase, maxAge: tokens.refreshExpiresIn ?? 60 * 60 * 24 * 30 });
}

export async function clearTokens() {
  const jar = await cookies();
  jar.delete({ name: ACCESS, path: cookieBase.path });
  jar.delete({ name: REFRESH, path: cookieBase.path });
}

export async function readTokens() {
  const jar = await cookies();
  return { access: jar.get(ACCESS)?.value ?? null, refresh: jar.get(REFRESH)?.value ?? null };
}

/** One call to the Sanga Ride API. Returns the raw Response so callers can pass status codes through. */
export function apiFetch(path: string, init: { method?: string; body?: string | null; token?: string | null; idempotencyKey?: string | null } = {}) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body) headers["Content-Type"] = "application/json";
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  if (init.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;
  return fetch(`${API_BASE}${path}`, { method: init.method ?? "GET", headers, body: init.body ?? undefined, cache: "no-store" });
}

/** Rotates the refresh token. Returns the new access token, or null when the session is over. */
export async function refreshSession(refreshToken: string) {
  const res = await apiFetch("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken }) });
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  const tokens: Tokens | undefined = json?.data?.tokens ?? json?.data;
  if (!tokens?.accessToken || !tokens.refreshToken) return null;
  await saveTokens(tokens);
  return tokens.accessToken;
}

const id = "[0-9a-fA-F-]{8,40}";

/**
 * Every API route the portal may call, by method. Anything else is refused, so the proxy can't be
 * used to reach the rest of the API with a business user's session.
 */
const allow: Record<string, RegExp[]> = {
  GET: [
    /^\/auth\/me$/,
    /^\/auth\/config$/,
    /^\/config$/,
    /^\/groups$/,
    new RegExp(`^/groups/${id}$`),
    new RegExp(`^/groups/${id}/(wallet|wallet/transactions|wallet/topups|rides|approvals)$`),
    new RegExp(`^/groups/${id}/wallet/(transactions|topups)/${id}$`),
    new RegExp(`^/approvals/${id}$`),
    /^\/ride-classes$/,
    new RegExp(`^/rides/${id}$`),
    new RegExp(`^/rides/${id}/receipt$`),
    /^\/airports$/,
    /^\/places$/,
    /^\/issues$/,
    /^\/issues\/categories$/,
    new RegExp(`^/issues/${id}$`),
    /^\/support\/home$/,
    /^\/notifications\/preferences$/,
  ],
  POST: [
    /^\/groups$/,
    new RegExp(`^/groups/${id}/invites$`),
    new RegExp(`^/groups/${id}/invites/${id}/cancel$`),
    new RegExp(`^/groups/${id}/wallet/topup$`),
    new RegExp(`^/groups/${id}/approvals/${id}/(approve|decline)$`),
    /^\/rides\/estimate$/,
    /^\/rides$/,
    /^\/rides\/passengers$/,
    new RegExp(`^/rides/passengers/${id}/otp/(verify|resend)$`),
    new RegExp(`^/rides/${id}/receipt/share$`),
    /^\/issues$/,
  ],
  PATCH: [new RegExp(`^/groups/${id}/members/${id}$`), /^\/notifications\/preferences$/],
  DELETE: [new RegExp(`^/groups/${id}/members/${id}$`), new RegExp(`^/groups/${id}/invites/${id}$`)],
};

export function isAllowed(method: string, path: string) {
  return (allow[method] ?? []).some((re) => re.test(path));
}

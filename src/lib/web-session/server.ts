// Server-only: imported by app/api route handlers, never by client components.
//
// One web session for Sanga Ride on the website (rider web booking and Sanga for Business). It uses
// the same account as the apps: phone + one-time code. The API tokens never reach the browser: they
// live in httpOnly cookies scoped to /api, and every API call goes through an allowlisted proxy.
// That also avoids the API's CORS list, which doesn't include the website.

import { cookies, headers } from "next/headers";

export const API_BASE = (process.env.SANGA_API_BASE ?? "https://api-staging.sangaride.com").replace(/\/$/, "");

const ACCESS = "sr_at";
const REFRESH = "sr_rt";
const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/api",
};

export type Tokens = { accessToken: string; refreshToken: string; expiresIn?: number; refreshExpiresIn?: number };

export const noStore = { "Cache-Control": "no-store" };

export function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...noStore, ...extra } });
}

export const fail = (status: number, code: string, message: string, extra: Record<string, string> = {}) =>
  json({ success: false, code, message }, status, extra);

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

/** The visitor's IP as the platform reports it, so the API can rate-limit per person, not per server. */
export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/**
 * One call to the Sanga Ride API with a timeout. Network failures and timeouts become a 503 JSON
 * response, so the portals can say the service is unavailable instead of failing silently.
 */
export async function apiFetch(path: string, init: { method?: string; body?: string | null; token?: string | null; idempotencyKey?: string | null; ip?: string | null } = {}) {
  const h: Record<string, string> = { Accept: "application/json" };
  if (init.body) h["Content-Type"] = "application/json";
  if (init.token) h.Authorization = `Bearer ${init.token}`;
  if (init.idempotencyKey) h["Idempotency-Key"] = init.idempotencyKey;
  // The API trusts X-Forwarded-For only alongside the shared edge secret (board #288), so its
  // per-visitor limits see the real visitor rather than this server.
  // The edge secret identifies this server to the API (rate limits per visitor, App Check exemption
  // for sign-in codes, board #303). The header name defaults to the one the API uses.
  if (process.env.TRUSTED_EDGE_SECRET) {
    h[process.env.TRUSTED_EDGE_HEADER || "X-Sanga-Edge-Secret"] = process.env.TRUSTED_EDGE_SECRET;
    if (init.ip && init.ip !== "unknown") h["X-Forwarded-For"] = init.ip;
  }
  try {
    return await fetch(`${API_BASE}${path}`, { method: init.method ?? "GET", headers: h, body: init.body ?? undefined, cache: "no-store", signal: AbortSignal.timeout(12_000) });
  } catch {
    return Response.json({ success: false, code: "service_unavailable", message: "Sanga Ride is temporarily unavailable. Try again in a moment." }, { status: 503 });
  }
}

/** Rotates the refresh token. Returns the new access token, or null when the session is over. */
export async function refreshSession(refreshToken: string) {
  const res = await apiFetch("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken }) });
  if (!res.ok) return null;
  const body = await res.json().catch(() => null);
  const tokens: Tokens | undefined = body?.data?.tokens ?? body?.data;
  if (!tokens?.accessToken || !tokens.refreshToken) return null;
  await saveTokens(tokens);
  return tokens.accessToken;
}

/**
 * Rejects state-changing requests that don't come from this site as JSON. SameSite=Strict cookies
 * already stop most cross-site requests; this also stops sibling subdomains and text/plain form posts.
 * Returns an error Response, or null when the request may continue.
 */
export async function guard(request: Request) {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD") return null;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = request.headers.get("origin");
  let originHost: string | null = null;
  try { originHost = origin ? new URL(origin).host : null; } catch {}
  if (!originHost || originHost !== host) return fail(403, "bad_origin", "This request must come from the Sanga Ride website.");
  const type = request.headers.get("content-type") ?? "";
  const hasBody = method !== "DELETE" && (request.headers.get("content-length") ?? "0") !== "0";
  if (hasBody && !type.toLowerCase().startsWith("application/json")) return fail(415, "unsupported_media_type", "Send JSON.");
  return null;
}

// Best-effort rate limiting per server instance. It stops bursts from one visitor or against one
// phone number; the API should also enforce its own limits per phone. For a hard global limit, back
// this with a shared store (for example Vercel KV / Upstash) when one is available.
const buckets = new Map<string, number[]>();
export function rateLimited(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return Math.ceil((windowMs - (now - hits[0])) / 1000);
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  return 0;
}

/** A valid access token for this request, or null. Never refreshes: refresh happens only in /api/auth/session. */
export async function accessToken() {
  return (await readTokens()).access;
}

// Short-lived memo of tokens the API has confirmed, so routes like address search can check the
// session without a round trip on every keystroke.
const verified = new Map<string, number>();
export async function hasValidSession() {
  const token = await accessToken();
  if (!token) return false;
  const until = verified.get(token);
  if (until && until > Date.now()) return true;
  const res = await apiFetch("/auth/me", { token });
  if (!res.ok) return false;
  verified.set(token, Date.now() + 5 * 60_000);
  if (verified.size > 5000) for (const [k, v] of verified) if (v < Date.now()) verified.delete(k);
  return true;
}

/**
 * Forwards an allowlisted call to the API with the signed-in user's token. On an expired session it
 * answers 401 `session_expired`; the browser then renews once through /api/auth/session and retries,
 * so parallel requests never race to rotate the same refresh token.
 */
export async function forward(request: Request, path: string[], allow: Record<string, RegExp[]>) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const apiPath = `/${path.map(encodeURIComponent).join("/")}`;
  const method = request.method.toUpperCase();
  if (!(allow[method] ?? []).some((re) => re.test(apiPath))) return fail(403, "not_allowed", "This action isn't available here.");

  const token = await accessToken();
  if (!token) return fail(401, "session_expired", "Your session needs renewing.");

  const url = new URL(request.url);
  const body = method === "GET" || method === "DELETE" ? null : await request.text();
  const res = await apiFetch(`${apiPath}${url.search}`, { method, body, token, idempotencyKey: request.headers.get("Idempotency-Key"), ip: await clientIp() });
  if (res.status === 401) return fail(401, "session_expired", "Your session needs renewing.");

  // Always answer JSON from our own domain, whatever the API sent.
  const text = await res.text();
  let payload: unknown;
  try { payload = JSON.parse(text); } catch { payload = { success: res.ok, code: res.ok ? "ok" : `http_${res.status}`, message: res.ok ? "" : "Something went wrong. Try again." }; }
  return json(payload, res.status, { "X-Content-Type-Options": "nosniff" });
}

export const idPattern = "[0-9a-fA-F-]{8,40}";

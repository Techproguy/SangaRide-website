// Client half of the website's web session: calls our own /api routes (never the Sanga Ride API
// directly), renews an expired session once for the whole page, and turns errors into readable messages.

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const friendly: Record<string, string> = {
  signed_out: "Your session ended. Sign in again.",
  session_expired: "Your session ended. Sign in again.",
  service_unavailable: "Sanga Ride is temporarily unavailable. Try again in a moment.",
  too_many_requests: "Too many attempts. Wait a few minutes and try again.",
  not_allowed: "You don't have permission to do that.",
  no_wallet_access: "You don't have access to the company wallet.",
};

async function send(url: string, init?: RequestInit & { idempotent?: boolean }, key?: string) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init?.body) headers["Content-Type"] = "application/json";
  if (key) headers["Idempotency-Key"] = key;
  try {
    return await fetch(url, { ...init, headers: { ...headers, ...(init?.headers as Record<string, string>) }, cache: "no-store" });
  } catch {
    throw new ApiError(0, "offline", "We couldn't reach Sanga Ride. Check your connection and try again.");
  }
}

// One renewal at a time for the whole page: parallel calls that find the session expired wait for
// the same /api/auth/session request, then retry once.
let renewing: Promise<boolean> | null = null;
export function renewSession() {
  renewing ??= fetch("/api/auth/session", { cache: "no-store" }).then((r) => r.ok).catch(() => false).finally(() => { renewing = null; });
  return renewing;
}

export async function request<T>(url: string, init?: RequestInit & { idempotent?: boolean }): Promise<T> {
  const key = init?.idempotent ? crypto.randomUUID() : undefined;
  let res = await send(url, init, key);
  if (res.status === 401 && (url.includes("/proxy/") || url.startsWith("/api/places"))) {
    const peek = await res.clone().json().catch(() => null);
    if (peek?.code === "session_expired" && (await renewSession())) res = await send(url, init, key);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    const code = json?.code ?? `http_${res.status}`;
    throw new ApiError(res.status, code === "session_expired" ? "signed_out" : code, friendly[code] ?? json?.message ?? "Something went wrong. Try again.");
  }
  return (json?.data ?? json) as T;
}


export const jsonBody = (data: unknown) => JSON.stringify(data);

/** Same account as the apps: phone + one-time code. */
export const webAuth = {
  session: <T>() => request<T>("/api/auth/session"),
  requestCode: (phone: string) => request<unknown>("/api/auth/request", { method: "POST", body: jsonBody({ phone }) }),
  verify: <T>(phone: string, code: string) => request<T>("/api/auth/verify", { method: "POST", body: jsonBody({ phone, code }) }),
  logout: () => request<unknown>("/api/auth/logout", { method: "POST" }),
};

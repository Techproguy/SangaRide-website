import { apiFetch, clearTokens, fail, json, readTokens, refreshSession } from "@/lib/web-session/server";

// Who is signed in. This is the only place a session is renewed, so parallel API calls never race
// to rotate the same refresh token: they get 401 session_expired, renew here once, and retry.
export async function GET() {
  const { access, refresh } = await readTokens();
  let token = access;
  if (!token && refresh) token = await refreshSession(refresh);
  if (!token) return fail(401, "signed_out", "Signed out.");
  let res = await apiFetch("/auth/me", { token });
  if (res.status === 401 && refresh) {
    token = await refreshSession(refresh);
    if (token) res = await apiFetch("/auth/me", { token });
  }
  if (res.status === 401) {
    await clearTokens();
    return fail(401, "signed_out", "Signed out.");
  }
  const body = await res.json().catch(() => ({}));
  return json(body, res.status);
}

import { apiFetch, clearTokens, readTokens, refreshSession } from "@/lib/business-portal/server";

// Who is signed in, refreshing the access token if it has expired. 401 means signed out.
export async function GET() {
  const { access, refresh } = await readTokens();
  let token = access;
  if (!token && refresh) token = await refreshSession(refresh);
  if (!token) return Response.json({ success: false, code: "signed_out" }, { status: 401 });
  let res = await apiFetch("/auth/me", { token });
  if (res.status === 401 && refresh) {
    token = await refreshSession(refresh);
    if (token) res = await apiFetch("/auth/me", { token });
  }
  if (res.status === 401) {
    await clearTokens();
    return Response.json({ success: false, code: "signed_out" }, { status: 401 });
  }
  return new Response(res.body, { status: res.status, headers: { "Content-Type": "application/json" } });
}

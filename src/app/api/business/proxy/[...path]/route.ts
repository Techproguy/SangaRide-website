import { apiFetch, isAllowed, readTokens, refreshSession } from "@/lib/business-portal/server";

// Forwards allowlisted calls to the Sanga Ride API with the signed-in user's token.
async function forward(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const apiPath = `/${path.map(encodeURIComponent).join("/")}`;
  const method = request.method.toUpperCase();
  if (!isAllowed(method, apiPath)) {
    return Response.json({ success: false, code: "not_allowed", message: "This action isn't available in the business portal." }, { status: 403 });
  }

  const { access, refresh } = await readTokens();
  let token = access ?? (refresh ? await refreshSession(refresh) : null);
  if (!token) return Response.json({ success: false, code: "signed_out", message: "Your session ended. Sign in again." }, { status: 401 });

  const search = new URL(request.url).search;
  const body = method === "GET" || method === "DELETE" ? null : await request.text();
  const idempotencyKey = request.headers.get("Idempotency-Key");
  const call = (t: string) => apiFetch(`${apiPath}${search}`, { method, body, token: t, idempotencyKey });

  let res = await call(token);
  if (res.status === 401 && refresh) {
    token = await refreshSession(refresh);
    if (token) res = await call(token);
  }
  const contentType = res.headers.get("Content-Type") ?? "application/json";
  return new Response(res.body, { status: res.status, headers: { "Content-Type": contentType, "Cache-Control": "no-store" } });
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };

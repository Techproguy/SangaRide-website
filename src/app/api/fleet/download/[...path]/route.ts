import { API_BASE, accessToken, fail } from "@/lib/web-session/server";

// CSV reports for owners and finance: earnings, trips, drivers. Streamed through as a file.
const allowed = /^\/fleets\/[0-9a-fA-F-]{8,40}\/reports\/(earnings|trips|drivers)$/;

export async function GET(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const path = `/${(await ctx.params).path.map(encodeURIComponent).join("/")}`;
  if (!allowed.test(path)) return fail(404, "not_found", "Not found.");
  const token = await accessToken();
  if (!token) return fail(401, "session_expired", "Sign in again to download.");
  const q = new URL(request.url).searchParams;
  const keep = new URLSearchParams({ format: "csv" });
  const from = q.get("from"), to = q.get("to");
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) keep.set("from", `${from}T00:00:00.000Z`);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) keep.set("to", `${to}T23:59:59.999Z`);
  const res = await fetch(`${API_BASE}${path}?${keep}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!res) return fail(503, "service_unavailable", "Download failed. Try again.");
  if (!res.ok) return new Response(await res.text(), { status: res.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  const name = `fleet-${path.split("/").pop()}.csv`;
  return new Response(res.body, { headers: { "Content-Type": res.headers.get("content-type") ?? "text/csv", "Content-Disposition": res.headers.get("content-disposition") ?? `attachment; filename="${name}"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

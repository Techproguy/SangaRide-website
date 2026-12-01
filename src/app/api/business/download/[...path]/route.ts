import { API_BASE, accessToken, fail } from "@/lib/web-session/server";

// Downloads company statements (JSON/PDF/CSV) and the rides CSV export for admins and finance.
// Only these two API routes; the file is streamed through with its own type and name.
const id = "[0-9a-fA-F-]{8,40}";
const allowed = [new RegExp(`^/groups/${id}/statements/\\d{4}(-\\d{2})?(\\.(pdf|csv))?$`), new RegExp(`^/groups/${id}/rides/export$`)];

export async function GET(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const path = `/${(await ctx.params).path.map(encodeURIComponent).join("/")}`;
  if (!allowed.some((re) => re.test(path))) return fail(404, "not_found", "Not found.");
  const token = await accessToken();
  if (!token) return fail(401, "session_expired", "Sign in again to download.");
  const q = new URL(request.url).searchParams;
  // The export takes ISO date-times: a "from" day starts at 00:00 UTC, a "to" day ends at 23:59:59.
  const keep = new URLSearchParams();
  const from = q.get("from"), to = q.get("to");
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) keep.set("from", `${from}T00:00:00.000Z`);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) keep.set("to", `${to}T23:59:59.999Z`);
  const res = await fetch(`${API_BASE}${path}${keep.size ? `?${keep}` : ""}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!res) return fail(503, "service_unavailable", "Download failed. Try again.");
  if (!res.ok) return new Response(await res.text(), { status: res.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  const type = res.headers.get("content-type") ?? "application/octet-stream";
  const name = path.split("/").pop() ?? "download";
  return new Response(res.body, {
    status: 200,
    headers: {
      "Content-Type": type,
      "Content-Disposition": res.headers.get("content-disposition") ?? `attachment; filename="${name.includes(".") ? name : `${name}.${type.includes("csv") ? "csv" : type.includes("pdf") ? "pdf" : "json"}`}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

import { apiFetch, clientIp, fail, json, rateLimited } from "@/lib/web-session/server";

// Public, read-only secure links: a shared trip, an active SOS and a shared receipt. No session;
// the unguessable token is the permission. Only these three API routes are reachable, GET only,
// and requests are rate-limited per visitor so tokens can't be brute-forced through the website.
const token = "[A-Za-z0-9_\\-]{8,128}";
const allowed = [
  new RegExp(`^/public/trips/${token}$`),
  new RegExp(`^/track/sos/${token}$`),
  new RegExp(`^/r/receipts/${token}$`),
];

export async function GET(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const path = `/${(await ctx.params).path.map(encodeURIComponent).join("/")}`;
  if (!allowed.some((re) => re.test(path))) return fail(404, "not_found", "This link isn't valid.");
  const wait = rateLimited(`public:${await clientIp()}`, 120, 60_000);
  if (wait) return fail(429, "too_many_requests", "Too many requests. Try again shortly.", { "Retry-After": String(wait) });
  const res = await apiFetch(path, { ip: await clientIp() });
  const body = await res.json().catch(() => ({ success: false, code: "unavailable", message: "This link can't be opened right now." }));
  return json(body, res.status, { "X-Robots-Tag": "noindex" });
}

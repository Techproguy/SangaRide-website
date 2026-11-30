import { apiFetch, clientIp, fail, guard, json, rateLimited } from "@/lib/web-session/server";

// Public secure links (no account; the unguessable token is the permission): shared trips, SOS,
// receipts, the passenger / web-safety-handoff link, delivery recipient links and reference lookup.
// Only these API routes are reachable. Reads are rate-limited per visitor; actions (Match Check,
// SOS, drop-off notes, "opened") must be same-origin JSON and have a tighter limit.
const t = "[A-Za-z0-9_\\-]{8,128}";
const reads = [
  new RegExp(`^/public/trips/${t}$`),
  new RegExp(`^/track/sos/${t}$`),
  new RegExp(`^/r/receipts/${t}$`),
  new RegExp(`^/public/passenger/${t}$`),
  new RegExp(`^/public/passenger/${t}/pin$`),
  new RegExp(`^/public/deliveries/${t}$`),
  new RegExp(`^/public/deliveries/${t}/code$`),
  /^\/public\/track\/[A-Za-z0-9_-]{4,40}$/,
];
const actions = [
  new RegExp(`^/public/passenger/${t}/(opened|match-check|sos)$`),
  new RegExp(`^/public/handoff/${t}/opened$`),
  new RegExp(`^/public/deliveries/${t}/instructions$`),
];

async function pathOf(ctx: { params: Promise<{ path: string[] }> }) {
  return `/${(await ctx.params).path.map(encodeURIComponent).join("/")}`;
}

async function pass(path: string, method: string, body: string | null) {
  const ip = await clientIp();
  const res = await apiFetch(path, { method, body, ip });
  const data = await res.json().catch(() => ({ success: false, code: "unavailable", message: "This link can't be opened right now." }));
  return json(data, res.status, { "X-Robots-Tag": "noindex" });
}

export async function GET(_request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const path = await pathOf(ctx);
  if (!reads.some((re) => re.test(path))) return fail(404, "not_found", "This link isn't valid.");
  const wait = rateLimited(`public:${await clientIp()}`, 120, 60_000);
  if (wait) return fail(429, "too_many_requests", "Too many requests. Try again shortly.", { "Retry-After": String(wait) });
  return pass(path, "GET", null);
}

export async function POST(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const path = await pathOf(ctx);
  if (!actions.some((re) => re.test(path))) return fail(404, "not_found", "This link isn't valid.");
  const wait = rateLimited(`public-action:${await clientIp()}`, 20, 60_000);
  if (wait) return fail(429, "too_many_requests", "Too many requests. Try again shortly.", { "Retry-After": String(wait) });
  return pass(path, "POST", (await request.text()) || "{}");
}

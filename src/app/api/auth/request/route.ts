import { apiFetch, clientIp, fail, guard, json, rateLimited } from "@/lib/web-session/server";

// Sends a sign-in code by SMS. Locked down against SMS pumping (toll fraud, board #303):
//  - only countries the API serves (from /auth/config), with the national number length it expects
//  - "+1" limited to the US and Canada: Caribbean +1 area codes are the usual premium-rate targets
//  - limits per visitor (burst and daily), per phone, per number prefix (sequential-number bots)
//    and an overall ceiling per server instance.
// The API enforces its own limits too; these stop abuse before it costs an SMS.

type Country = { code: string; dialCode: string; nationalNumberLength?: number };
let countriesCache: { at: number; list: Country[] } | null = null;
const fallback: Country[] = [
  { code: "NG", dialCode: "+234", nationalNumberLength: 10 },
  { code: "US", dialCode: "+1", nationalNumberLength: 10 },
];

async function servedCountries() {
  if (countriesCache && Date.now() - countriesCache.at < 10 * 60_000) return countriesCache.list;
  const res = await apiFetch("/auth/config");
  const body = await res.json().catch(() => null);
  const list = (body?.data?.countries as Country[] | undefined)?.filter((c) => c?.dialCode) ?? [];
  countriesCache = { at: Date.now(), list: list.length ? list : fallback };
  return countriesCache.list;
}

// NANP area codes outside the US and Canada (Caribbean and Pacific territories that share +1).
const nonUsNanp = new Set([
  "242", "246", "264", "268", "284", "340", "345", "441", "473", "649", "658", "664", "670", "671", "684",
  "721", "758", "767", "784", "787", "809", "829", "849", "868", "869", "876", "939",
]);

function allowedNumber(phone: string, countries: Country[]) {
  // Longest dial code first so +1 doesn't shadow a longer code.
  const match = [...countries].sort((a, b) => b.dialCode.length - a.dialCode.length).find((c) => phone.startsWith(c.dialCode));
  if (!match) return false;
  const national = phone.slice(match.dialCode.length);
  if (match.nationalNumberLength && national.length !== match.nationalNumberLength) return false;
  if (match.dialCode === "+1" && (nonUsNanp.has(national.slice(0, 3)) || /^[01]/.test(national))) return false;
  return true;
}

export async function POST(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const { phone } = (await request.json().catch(() => ({}))) as { phone?: string };
  if (!phone || !/^\+\d{8,15}$/.test(phone)) return fail(400, "invalid_phone", "Enter your phone number with its country code.");
  if (!allowedNumber(phone, await servedCountries())) {
    return fail(400, "country_not_supported", "Sanga Ride isn't available for this phone number yet. Use a Nigerian or US number.");
  }

  const ip = await clientIp();
  const prefix = phone.slice(0, phone.length - 4); // same block of numbers, e.g. +95965134xxxx
  const wait =
    rateLimited(`otp:ip:${ip}`, 5, 10 * 60_000) ||
    rateLimited(`otp:ip-day:${ip}`, 15, 24 * 60 * 60_000) ||
    rateLimited(`otp:phone:${phone}`, 3, 10 * 60_000) ||
    rateLimited(`otp:prefix:${prefix}`, 4, 60 * 60_000) ||
    rateLimited("otp:all", 300, 10 * 60_000);
  if (wait) return fail(429, "too_many_requests", `Too many codes requested. Try again in ${Math.ceil(wait / 60)} minute(s).`, { "Retry-After": String(wait) });

  const res = await apiFetch("/auth/otp/request", { method: "POST", body: JSON.stringify({ phone, purpose: "login" }), ip });
  const body = await res.json().catch(() => ({}));
  // Never hand a code back to the browser, even where a test environment includes one.
  if (body?.data?.otp) delete body.data.otp.code;
  // The API only sends codes to attested apps, and to this site when it sends the edge secret
  // (TRUSTED_EDGE_SECRET). Without it the API's reply ("update the app") makes no sense on the web.
  const code = body?.code ?? body?.errors?.[0]?.code;
  if (res.status === 403 && String(code).toLowerCase() === "app_check_required") {
    console.error("auth/request: API refused with app_check_required. Is TRUSTED_EDGE_SECRET set?");
    return fail(503, "web_sign_in_unavailable", "Signing in on the website isn't available right now. Please use the Sanga Ride app, or try again later.");
  }
  return json(body, res.status);
}

import { apiFetch, clientIp, fail, guard, json, rateLimited } from "@/lib/web-session/server";

// Sends a sign-in code by SMS. Limited per visitor and per phone number so the route can't be used
// to send text after text (SMS-pumping fraud).
export async function POST(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const { phone } = (await request.json().catch(() => ({}))) as { phone?: string };
  if (!phone || !/^\+\d{8,15}$/.test(phone)) return fail(400, "invalid_phone", "Enter your phone number with its country code.");

  const ip = await clientIp();
  const wait = rateLimited(`otp:ip:${ip}`, 5, 10 * 60_000) || rateLimited(`otp:phone:${phone}`, 3, 10 * 60_000);
  if (wait) return fail(429, "too_many_requests", `Too many codes requested. Try again in ${Math.ceil(wait / 60)} minute(s).`, { "Retry-After": String(wait) });

  const res = await apiFetch("/auth/otp/request", { method: "POST", body: JSON.stringify({ phone, purpose: "login" }), ip });
  const body = await res.json().catch(() => ({}));
  // Never hand a code back to the browser, even where a test environment includes one.
  if (body?.data?.otp) delete body.data.otp.code;
  return json(body, res.status);
}

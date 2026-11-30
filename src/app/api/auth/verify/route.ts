import { apiFetch, clientIp, fail, guard, json, rateLimited, saveTokens } from "@/lib/web-session/server";

export async function POST(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const { phone, code } = (await request.json().catch(() => ({}))) as { phone?: string; code?: string };
  if (!phone || !code) return fail(400, "validation_failed", "Enter the code we sent you.");
  const ip = await clientIp();
  const wait = rateLimited(`verify:ip:${ip}`, 10, 10 * 60_000);
  if (wait) return fail(429, "too_many_requests", "Too many attempts. Wait a few minutes and try again.", { "Retry-After": String(wait) });

  const res = await apiFetch("/auth/otp/verify", { method: "POST", body: JSON.stringify({ phone, code, purpose: "login" }), ip });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const friendly = /invalid|wrong|incorrect/i.test(body?.message ?? "") ? "That code isn't right. Check it and try again." : body?.message;
    return fail(res.status, body?.code ?? "verify_failed", friendly ?? "We couldn't sign you in. Try again.");
  }
  const tokens = body?.data?.tokens;
  if (!tokens?.accessToken) return fail(502, "no_session", "We couldn't sign you in. Try again.");
  await saveTokens(tokens);
  return json({ success: true, data: { user: body.data.user, onboarding: body.data.onboarding ?? null } });
}

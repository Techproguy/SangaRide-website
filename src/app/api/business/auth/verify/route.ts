import { apiFetch, saveTokens } from "@/lib/business-portal/server";

export async function POST(request: Request) {
  const { phone, code } = (await request.json().catch(() => ({}))) as { phone?: string; code?: string };
  if (!phone || !code) return Response.json({ success: false, code: "validation_failed", message: "Enter the code we sent you." }, { status: 400 });
  const res = await apiFetch("/auth/otp/verify", { method: "POST", body: JSON.stringify({ phone, code, purpose: "login" }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return Response.json(json, { status: res.status });
  const tokens = json?.data?.tokens;
  if (!tokens?.accessToken) return Response.json({ success: false, code: "no_session", message: "We couldn't sign you in. Try again." }, { status: 502 });
  await saveTokens(tokens);
  return Response.json({ success: true, data: { user: json.data.user } });
}

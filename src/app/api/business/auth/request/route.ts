import { apiFetch } from "@/lib/business-portal/server";

// Sends the sign-in code. Same phone + one-time code identity as the rider app.
export async function POST(request: Request) {
  const { phone } = (await request.json().catch(() => ({}))) as { phone?: string };
  if (!phone || !/^\+\d{8,15}$/.test(phone)) {
    return Response.json({ success: false, code: "invalid_phone", message: "Enter your phone number with its country code." }, { status: 400 });
  }
  const res = await apiFetch("/auth/otp/request", { method: "POST", body: JSON.stringify({ phone, purpose: "login" }) });
  const json = await res.json().catch(() => ({}));
  // Never hand a code back to the browser, even where a test environment includes one.
  if (json?.data?.otp) delete json.data.otp.code;
  return Response.json(json, { status: res.status });
}

import { apiFetch, clearTokens, readTokens } from "@/lib/business-portal/server";

export async function POST() {
  const { access, refresh } = await readTokens();
  if (access) await apiFetch("/auth/logout", { method: "POST", token: access, body: JSON.stringify(refresh ? { refreshToken: refresh } : {}) }).catch(() => null);
  await clearTokens();
  return Response.json({ success: true });
}

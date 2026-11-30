import { apiFetch, clearTokens, guard, json, readTokens } from "@/lib/web-session/server";

export async function POST(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const { access, refresh } = await readTokens();
  if (access) await apiFetch("/auth/logout", { method: "POST", token: access, body: JSON.stringify(refresh ? { refreshToken: refresh } : {}) });
  await clearTokens();
  return json({ success: true });
}

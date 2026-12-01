import { headers } from "next/headers";
import { API_BASE, accessToken, fail, json, rateLimited, clientIp } from "@/lib/web-session/server";

// Uploads one document (verification papers) to the API's POST /uploads as multipart, with the
// signed-in user's token. Same-origin only; images and PDFs up to 10 MB.
export async function POST(request: Request) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  let originHost: string | null = null;
  try { originHost = request.headers.get("origin") ? new URL(request.headers.get("origin")!).host : null; } catch {}
  if (!originHost || originHost !== host) return fail(403, "bad_origin", "This request must come from the Sanga Ride website.");
  const token = await accessToken();
  if (!token) return fail(401, "session_expired", "Your session needs renewing.");
  const wait = rateLimited(`upload:${await clientIp()}`, 20, 10 * 60_000);
  if (wait) return fail(429, "too_many_requests", "Too many uploads. Try again shortly.");

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(400, "validation_failed", "Choose a file to upload.");
  if (file.size > 10 * 1024 * 1024) return fail(413, "file_too_large", "Files must be 10 MB or smaller.");
  if (!/^(image\/(jpeg|png|webp|heic)|application\/pdf)$/.test(file.type)) return fail(415, "unsupported_type", "Upload a photo (JPG, PNG, WEBP, HEIC) or a PDF.");

  const out = new FormData();
  out.append("file", file, file.name);
  out.append("purpose", "verification_document");
  const res = await fetch(`${API_BASE}/uploads`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: out, cache: "no-store", signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!res) return fail(503, "service_unavailable", "Upload failed. Try again.");
  const body = await res.json().catch(() => ({ success: false, message: "Upload failed. Try again." }));
  return json(body, res.status);
}

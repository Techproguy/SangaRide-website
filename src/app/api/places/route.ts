import { clientIp, fail, hasValidSession, json, rateLimited } from "@/lib/web-session/server";

// Address search for booking, through Google Places (Text Search). Signed-in riders (session the API
// confirms) get normal limits; signed-out visitors get tight ones. Needs a server-side
// GOOGLE_MAPS_API_KEY with the Places API enabled.
export async function GET(request: Request) {
  // Signed-out visitors can search too (to see prices before signing in), with much tighter
  // limits so nobody can run up the Google bill: per visitor per minute and per day, plus a ceiling.
  const ip = await clientIp();
  const signedIn = await hasValidSession();
  const wait = signedIn
    ? rateLimited(`places:${ip}`, 60, 60_000)
    : rateLimited(`places-anon:${ip}`, 15, 60_000) || rateLimited(`places-anon-day:${ip}`, 100, 86_400_000) || rateLimited("places-anon-all", 2000, 86_400_000);
  if (wait) return fail(429, "too_many_requests", "Slow down a little and try again.", { "Retry-After": String(wait) });
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return fail(501, "search_unavailable", "Address search isn't set up yet.");

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const region = url.searchParams.get("region") === "US" ? "us" : "ng";
  if (q.length < 3) return json({ success: true, data: { places: [] } });

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location" },
    body: JSON.stringify({ textQuery: q, regionCode: region, maxResultCount: 6 }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null);
  if (!res?.ok) return fail(502, "search_failed", "Address search failed. Try again.");
  const body = (await res.json()) as { places?: { id: string; displayName?: { text: string }; formattedAddress?: string; location?: { latitude: number; longitude: number } }[] };
  const places = (body.places ?? [])
    .filter((p) => p.location)
    .map((p) => ({ id: p.id, name: p.displayName?.text ?? p.formattedAddress ?? "", address: p.formattedAddress ?? "", latitude: p.location!.latitude, longitude: p.location!.longitude }));
  return json({ success: true, data: { places } });
}

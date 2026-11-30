import { readTokens } from "@/lib/business-portal/server";

// Address search for the booking form, through Google Places (Text Search). Needs a server-side
// GOOGLE_MAPS_API_KEY with the Places API enabled; without one the form falls back to saved places
// and airports, and says why.
export async function GET(request: Request) {
  const { access, refresh } = await readTokens();
  if (!access && !refresh) return Response.json({ success: false, code: "signed_out" }, { status: 401 });
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return Response.json({ success: false, code: "search_unavailable", message: "Address search isn't set up yet." }, { status: 501 });

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const region = url.searchParams.get("region") === "US" ? "us" : "ng";
  if (q.length < 3) return Response.json({ success: true, data: { places: [] } });

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location" },
    body: JSON.stringify({ textQuery: q, regionCode: region, maxResultCount: 6 }),
    cache: "no-store",
  });
  if (!res.ok) return Response.json({ success: false, code: "search_failed", message: "Address search failed. Try again." }, { status: 502 });
  const json = (await res.json()) as { places?: { id: string; displayName?: { text: string }; formattedAddress?: string; location?: { latitude: number; longitude: number } }[] };
  const places = (json.places ?? [])
    .filter((p) => p.location)
    .map((p) => ({ id: p.id, name: p.displayName?.text ?? p.formattedAddress ?? "", address: p.formattedAddress ?? "", latitude: p.location!.latitude, longitude: p.location!.longitude }));
  return Response.json({ success: true, data: { places } });
}

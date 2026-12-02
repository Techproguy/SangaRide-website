// Client data layer for rider web booking. Shapes follow the live Sanga Ride API (read 30 Nov 2026)
// and the rider app's models, so the web and the app book and track the same rides.

import { jsonBody as body, request, webAuth } from "@/lib/web-session/client";

export { ApiError } from "@/lib/web-session/client";

const api = <T>(path: string, init?: RequestInit & { idempotent?: boolean }) => request<T>(`/api/rider/proxy${path}`, init);
export const riderProxy = "/api/rider/proxy";

export type Me = { id: string; firstName: string; lastName: string; phone: string; email?: string; country?: string; verification?: { isVerified?: boolean; selfie?: { status?: string } }; onboarding?: { isComplete?: boolean } };
export type Point = { latitude: number; longitude: number; address?: string; name?: string };
export type RideClass = { id: string; code: string; name: string; tagline: string; seatsMin: number; seatsMax: number; available: boolean; vehicleType: string };
/** Moto carries bike deliveries only, never passengers (pricing policy, 2 Dec 2026). Hidden from ride booking until the API stops listing it (#381). */
export const passengerClasses = (cs: RideClass[]) => cs.filter((c) => c.code !== "moto" && c.vehicleType !== "motorcycle");
export type Money = number | { amount: number; currency?: string } | null | undefined;
export const amount = (m: Money): number | null => (m === null || m === undefined ? null : typeof m === "number" ? m : Number(m.amount));

export type Estimate = { total: Money; quoteId?: string; lines?: { code: string; label: string; amount: Money }[]; distanceKm?: number; durationMin?: number };
export type Driver = { id: string; displayName?: string; firstName?: string; photoUrl?: string | null; rating?: number; ridesCompleted?: number; vehicle?: { make?: string | null; model?: string | null; year?: number | null; colour?: string | null; plateNumber?: string | null; featureLabels?: string[] } };
export type Offer = { id: string; status?: string; etaMin?: number; distanceKm?: number; driver: Driver; fee?: Money; amount?: Money; riderFare?: Money; counterOfferAmount?: Money; type?: string };

export type RideStatus = "searching" | "checking" | "sending" | "offers" | "scheduled" | "requested" | "accepted" | "driver_arrived" | "pin_verified" | "in_progress" | "arrived_at_dropoff" | "payment_pending" | "completed" | "cancelled" | "no_driver_found" | string;

export type Ride = {
  id: string;
  ref: string;
  status: RideStatus;
  kind: "ride" | "delivery" | "airport" | string;
  rideClass?: { id: string; code: string; name: string };
  pickup: Point;
  dropoff: Point;
  stops?: Point[];
  agreedFare?: number | null;
  finalFare?: number | null;
  riderFare?: number | null;
  recommendedFare?: number | null;
  paymentMethod?: string | null;
  scheduledFor?: string | null;
  createdAt: string;
  driver?: Driver | null;
  pin?: { required: boolean; digits: number; verified: boolean; available: boolean; expiresAt?: string; expired?: boolean; attemptsLeft?: number } | null;
  payment?: { status?: string; paid?: boolean; method?: string; amount?: number; outstandingAmount?: number; currency?: string } | null;
  rating?: unknown;
  matching?: { expiresAt?: string; steps?: { key: string; title?: string; state?: string }[] } | null;
  passenger?: { name?: string; fullName?: string; phone?: string } | null;
  package?: { itemName?: string; tier?: string; recipient?: { name?: string; phone?: string } } | null;
  cancellationReason?: string | null;
  timestamps?: Record<string, string | null>;
};

export type Payment = { rideId: string; amount: number; outstandingAmount: number; totalDue: number; currency: string; status: string; method: string | null; allowedMethods: string[]; paidAt?: string | null };
export type Pin = { pin?: string; code?: string; digits?: number; expiresAt?: string; attemptsLeft?: number };
export type Wallet = { balance: number; outstandingBalance: number; currency: string; recentTransactions: { id: string; kind?: string; type?: string; direction?: string; amount: number; description?: string; status?: string; createdAt: string; reference?: string }[] };
export type SavedPlace = { id: string; label?: string; name: string; latitude: number; longitude: number; address: string };
export type Contact = { id: string; name: string; phone: string; status: string; verifiedAt?: string | null };
export type MeState = { activeTrip?: { id: string } | null; activeRideRequest?: { id: string } | null; tripNeedingPayment?: { id: string } | null; tripNeedingRating?: { id: string } | null; activeSos?: { id: string } | null; outstandingBalance?: number };
export type DeliveryConfig = { packageTypes: { value: string; label: string }[]; sizes: { value: string; label: string; subtitle: string }[]; tiers: { value: string; label: string; subtitle: string }[]; highValueThreshold?: number; highValueMessage?: string; prohibitedNote?: string };
export type DeliveryQuote = { quoteId?: string; expiresAt?: string; tiers?: { id: string; fare: Money; etaMinutes?: number[]; recommended?: boolean }[]; recommendedTier?: string };

const list = <T>(d: unknown, ...keys: string[]): T[] => {
  if (Array.isArray(d)) return d as T[];
  for (const k of keys) { const v = (d as Record<string, unknown> | null)?.[k]; if (Array.isArray(v)) return v as T[]; }
  return [];
};

export const auth = {
  session: () => webAuth.session<Me>(),
  logout: webAuth.logout,
};

export const rider = {
  state: () => api<MeState>("/me/state"),
  config: () => api<{ emergencyNumber?: string; currency?: { code: string } }>("/config"),
  classes: () => api<unknown>("/ride-classes").then((d) => passengerClasses(list<RideClass>(d, "classes", "rideClasses"))),
  rules: () => api<{ scheduleLeadMinutes: number; windowDays: number; maxStops: number; holdSeconds: number }>("/rides/booking-rules"),
  estimate: (data: unknown) => api<Estimate>("/rides/estimate", { method: "POST", body: body(data) }),
  book: (data: unknown) => api<Ride & { approvalRequired?: boolean }>("/rides", { method: "POST", idempotent: true, body: body(data) }),
  ride: (id: string) => api<Ride>(`/rides/${id}`),
  rides: (page = 1, limit = 20) => api<unknown>(`/rides?page=${page}&limit=${limit}`).then((d) => ({ rides: list<Ride>(d, "rides", "items"), meta: (d as { meta?: { hasMore?: boolean } })?.meta })),
  offers: (id: string) => api<unknown>(`/rides/${id}/offers`).then((d) => list<Offer>(d, "offers", "items")),
  acceptOffer: (id: string, offerId: string) => api<{ offerId?: string; expiresAt?: string; etaMin?: number }>(`/rides/${id}/offers/${offerId}/accept`, { method: "POST", idempotent: true }),
  confirmOffer: (id: string, offerId: string) => api<{ ride?: { id: string } }>(`/rides/${id}/offers/${offerId}/confirm`, { method: "POST", idempotent: true }),
  ignoreOffer: (id: string, offerId: string) => api<unknown>(`/rides/${id}/offers/${offerId}/ignore`, { method: "POST", idempotent: true }),
  releaseHold: (id: string) => api<unknown>(`/rides/${id}/offers/selected`, { method: "DELETE" }),
  retry: (id: string) => api<unknown>(`/rides/${id}/retry`, { method: "POST", idempotent: true }),
  cancelPreview: (id: string) => api<{ fee?: Money; feeAmount?: number; free?: boolean; message?: string; reasons?: { code: string; label: string }[] }>(`/rides/${id}/cancellation-preview`),
  cancel: (id: string, reasonCode?: string) => api<unknown>(`/rides/${id}/cancel`, { method: "POST", idempotent: true, body: body({ reasonCode }) }),
  matchCheck: (id: string, matches: boolean, reasonCode?: string) => api<unknown>(`/rides/${id}/match-check`, { method: "POST", idempotent: true, body: body({ matches, reasonCode }) }),
  revealPin: (id: string) => api<Pin>(`/rides/${id}/pin`, { method: "POST", idempotent: true }),
  regeneratePin: (id: string) => api<Pin>(`/rides/${id}/pin/regenerate`, { method: "POST", idempotent: true }),
  payment: (id: string) => api<Payment>(`/rides/${id}/payment`),
  pay: (id: string, method: "cash" | "wallet") => api<Payment>(`/rides/${id}/payment`, { method: "POST", idempotent: true, body: body({ method }) }),
  share: (id: string) => api<{ url: string }>(`/rides/${id}/share`, { method: "POST", idempotent: true }),
  timeline: (id: string) => api<{ events: { key: string; title: string; at?: string | null; state: string }[] }>(`/rides/${id}/timeline`),
  ratingTags: () => api<{ code: string; label: string }[]>("/ratings/tags"),
  rate: (id: string, stars: number, tags: string[], review?: string) => api<unknown>(`/rides/${id}/rating`, { method: "POST", idempotent: true, body: body({ stars, tags, review: review || undefined }) }),
  receipt: (id: string) => api<{ lines?: { code: string; label: string; amount: Money }[]; totalPaid?: Money; payment?: { display?: string } }>(`/rides/${id}/receipt`),
  shareReceipt: (id: string) => api<{ url?: string; link?: string }>(`/rides/${id}/receipt/share`, { method: "POST", idempotent: true, body: body({ channel: "link" }) }),
  reportIssue: (id: string, category: string, description?: string) => api<unknown>(`/rides/${id}/issues`, { method: "POST", idempotent: true, body: body({ category, description: description || null }) }),
  lostItem: (id: string, description: string, contactPhone?: string) => api<unknown>(`/rides/${id}/lost-item`, { method: "POST", idempotent: true, body: body({ description, contactPhone }) }),
  issueCategories: () => api<{ code: string; title: string; subtitle?: string; appliesTo?: string[] }[]>("/issues/categories"),
  addPassenger: (fullName: string, phone: string) => api<{ id: string }>("/rides/passengers", { method: "POST", body: body({ fullName, phone }) }),
  verifyPassenger: (id: string, code: string) => api<unknown>(`/rides/passengers/${id}/otp/verify`, { method: "POST", body: body({ code }) }),
  resendPassenger: (id: string) => api<unknown>(`/rides/passengers/${id}/otp/resend`, { method: "POST" }),
  deliveryConfig: () => api<DeliveryConfig>("/deliveries/config"),
  deliveryEstimate: (data: unknown) => api<DeliveryQuote & Record<string, unknown>>("/deliveries/estimate", { method: "POST", body: body(data) }),
  packageCheck: (data: unknown) => api<{ allowed?: boolean; message?: string; highValue?: boolean }>("/deliveries/package/check", { method: "POST", body: body(data) }),
  wallet: () => api<Wallet>("/wallet"),
  topUp: (amountValue: number) => api<{ id: string; status: string; authorizationUrl?: string; instructions?: string; reference?: string }>("/wallet/topup", { method: "POST", idempotent: true, body: body({ amount: amountValue, method: "bank_transfer" }) }),
  places: () => api<unknown>("/places").then((d) => list<SavedPlace>(d, "places")),
  savePlace: (label: string, p: { name: string; address: string; latitude: number; longitude: number }) => api<SavedPlace>("/places", { method: "POST", body: body({ label, ...p }) }),
  deletePlace: (id: string) => api<unknown>(`/places/${id}`, { method: "DELETE" }),
  contacts: () => api<unknown>("/safety/emergency-contacts").then((d) => list<Contact>(d, "contacts")),
  addContact: (name: string, phone: string) => api<Contact>("/safety/emergency-contacts", { method: "POST", body: body({ name, phone }) }),
  verifyContact: (id: string, code: string) => api<unknown>(`/safety/emergency-contacts/${id}/verify`, { method: "POST", body: body({ code }) }),
  resendContact: (id: string) => api<unknown>(`/safety/emergency-contacts/${id}/resend-code`, { method: "POST" }),
  removeContact: (id: string) => api<unknown>(`/safety/emergency-contacts/${id}`, { method: "DELETE" }),
  sos: (rideId?: string, location?: { latitude: number; longitude: number }) => api<{ id: string; status?: string; graceSeconds?: number }>("/safety/sos", { method: "POST", idempotent: true, body: body({ rideId: rideId ?? null, location: location ?? null }) }),
  cancelSos: (id: string) => api<unknown>(`/safety/sos/${id}/cancel`, { method: "POST", idempotent: true }),
  safetyCenter: () => api<{ maxContacts?: number; sosGraceSeconds?: number; emergencyNumber?: string }>("/safety/center"),
  issues: () => api<unknown>("/issues").then((d) => list<{ id: string; reference?: string; category?: string; title?: string; status?: string; createdAt?: string }>(d, "issues", "items")),
  supportContact: () => api<{ email?: string; hours?: string; chatAvailable?: boolean; emergencyNumber?: string }>("/support/contact"),
  updateMe: (patch: { firstName?: string; lastName?: string; email?: string }) => api<Me>("/me", { method: "PATCH", body: body(patch) }),
};

/** Prices before sign-in: same reply as the signed-in estimate, without a quote. */
async function publicCall<T>(path: string, init?: RequestInit) {
  return request<T>(`/api/public${path}`, init);
}
export const publicRider = {
  classes: (at?: { latitude: number; longitude: number }) => publicCall<unknown>(`/public/ride-classes${at ? `?lat=${at.latitude}&lng=${at.longitude}` : ""}`).then((d) => passengerClasses(list<RideClass>(d, "classes", "rideClasses", "items"))),
  estimate: (data: unknown) => publicCall<Estimate>("/public/rides/estimate", { method: "POST", body: body(data) }),
};

export type FavoriteDriver = { driverId?: string; id?: string; displayName?: string; firstName?: string; photoUrl?: string | null; rating?: number; vehicle?: Driver["vehicle"]; addedAt?: string };
export const favorites = {
  // Rows are {driverId, addedAt, driver{displayName, rating, vehicle, …}}; flattened for the screens.
  list: () => api<unknown>("/rides/favorite-drivers").then((d) => list<{ driverId?: string; addedAt?: string; driver?: Driver & { displayName?: string } } & FavoriteDriver>(d, "drivers", "favorites", "items").map((r) => ({ ...r, ...(r.driver ?? {}), driverId: r.driverId ?? r.driver?.id ?? r.id }) as FavoriteDriver)),
  add: (driverId: string) => api<unknown>("/rides/favorite-drivers", { method: "POST", idempotent: true, body: body({ driverId }) }),
  remove: (driverId: string) => api<unknown>(`/rides/favorite-drivers/${driverId}`, { method: "DELETE" }),
};

export const searching = (s: RideStatus) => ["searching", "checking", "sending", "requested", "scheduled", "offers"].includes(s);
export const onTrip = (s: RideStatus) => ["accepted", "driver_arrived", "pin_verified", "in_progress", "arrived_at_dropoff", "payment_pending"].includes(s);
export const vehicleLine = (d?: Driver | null) => {
  const v = d?.vehicle;
  return [v?.colour, v?.make, v?.model].filter(Boolean).join(" ");
};

/**
 * The API returns share links on its own domain, which answer JSON. Point people at the website's
 * page for the same token instead (/t, /r/receipts), which renders it for anyone.
 */
export function siteLink(apiUrl: string, kind: "trip" | "receipt") {
  const token = apiUrl.match(/([A-Za-z0-9_-]{8,128})(?:\.pdf)?\/?$/)?.[1];
  if (!token || typeof window === "undefined") return apiUrl;
  return `${window.location.origin}${kind === "trip" ? "/t/" : "/r/receipts/"}${token}`;
}

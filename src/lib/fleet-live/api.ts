// Client data layer for the live fleet portal (board #287). Shapes follow the typed /api-json
// (staging 8ec556c). Money is in major units; lists come as {items} ({fleets}/{members} for those two).

import { jsonBody as body, request, webAuth } from "@/lib/web-session/client";

export { ApiError } from "@/lib/web-session/client";

const api = <T>(path: string, init?: RequestInit & { idempotent?: boolean }) => request<T>(`/api/fleet/proxy${path}`, init);
const items = <T>(d: unknown): T[] => (Array.isArray(d) ? d : ((d as { items?: T[]; fleets?: T[]; members?: T[] })?.items ?? (d as { fleets?: T[] })?.fleets ?? (d as { members?: T[] })?.members ?? [])) as T[];

export type FleetRole = "owner" | "operations" | "finance" | "viewer";
export type Verification = "submitted" | "more_info" | "approved" | "rejected" | string;
export type Fleet = {
  id: string; name: string; legalName: string; registrationNumber: string; market: "NG" | "US" | string; address: string;
  phone?: string | null; email?: string | null; description?: string | null; status: string;
  verificationStatus: Verification; verificationNote?: string | null; settlementMode: "sanga_managed" | "fleet_managed" | string;
  role: FleetRole; joinCode?: string | null; createdAt?: string;
};
export type TeamMember = { id: string; name?: string | null; phone: string; role: FleetRole; status: "active" | "invited" | string; joinedAt?: string | null };
export type Settlement = { mode: "sanga_managed" | "fleet_managed"; commissionRate: number; defaultSplit: { driverPercent: number; fleetPercent: number }; effectiveFrom: string | null; isDefault?: boolean; pendingChange: { mode?: string; defaultSplit?: { driverPercent: number; fleetPercent: number }; effectiveFrom: string } | null };
export type Overview = { activeDrivers: number; onlineNow: number; tripsToday: number; earningsToday?: number | null; alerts: number };
export type VehicleType = "car" | "motorcycle" | "suv" | "minivan";
export type VehicleDocument = { type: string; label?: string; required?: boolean; expiresAt?: string | null; uploaded?: boolean; state?: "ok" | "expiring" | "expired" | "missing" };
/** Sanga Assist approval (board #328). Set by Sanga staff only; fleets can view it, never change it. */
export type AssistStatus = { status: string; expiresAt?: string | null };
export type Vehicle = { id: string; make: string; model: string; plateNumber: string; year?: number | null; colour?: string | null; status?: "active" | "retired"; vehicleType?: VehicleType; assignedDriverId?: string | null; documents?: { status?: "complete" | "incomplete"; blocking?: string[]; items?: VehicleDocument[] }; eligible?: boolean; assist?: AssistStatus | null };
export type DriverStatus = "active" | "suspended" | "removed" | "left";
export type FleetDriver = { driverId: string; name?: string | null; phone?: string | null; status?: DriverStatus; online?: boolean; rating?: number | null; vehicleId?: string | null; joinedAt?: string };
export type FleetDriverDetail = FleetDriver & {
  relationship?: { status?: string; joinedAt?: string; leftAt?: string | null; reason?: string | null };
  assignedVehicle?: { id: string; make?: string; model?: string; year?: number | null; colour?: string | null; plateNumber?: string; status?: string } | null;
  eligibility?: { approvalStatus?: string | null; eligible?: boolean };
  assist?: AssistStatus | null;
  split?: { driverPercent: number; fleetPercent: number; overrideActive?: boolean };
};
export type Invite = { id: string; phone: string; status: string; createdAt?: string; respondedAt?: string | null };
export type Assignment = { id: string; driverId: string; vehicleId: string; startsAt?: string; endsAt?: string | null; status?: "active" | "ended" };
export type EarningsRow = { rideId: string; reference?: string; driverId?: string; completedAt?: string; fare: number; sangaCommission: number; postCommission: number; driverAmount?: number; fleetAmount?: number; adjustments?: number; settlementState?: string };
export type Earnings = { totals: { trips: number; fare: number; sangaCommission: number; postCommission: number; driverAmount: number; fleetAmount: number }; items: EarningsRow[]; nextCursor: number | null };
export type Trip = { id: string; reference?: string; kind?: string; status: string; driverId?: string; fare?: number; createdAt?: string; completedAt?: string | null };
export type TripDetail = Trip & { pickup?: { address?: string | null }; dropoff?: { address?: string | null }; timeline?: { key: string; at?: string }[]; earnings?: EarningsRow };
export type Alert = { type: string; severity?: "critical" | "warning" | "info"; message?: string; target?: { kind: "vehicle" | "driver"; id: string } | null };
export type IssueKind = "incident" | "maintenance";
export type Issue = { id: string; kind?: IssueKind; title: string; description?: string | null; status: string; vehicleId?: string | null; driverId?: string | null; history?: { status: string; at: string; by?: string | null; note?: string }[]; createdAt?: string };
export type DocumentTypes = { market: string; types: { type: string; label: string; required: boolean; expires: boolean }[]; expiryWarningDays: number };
export type AuditRow = { id: string; actorUserId?: string; action: string; subjectType?: string; subjectId?: string; detail?: Record<string, unknown> | null; createdAt: string };

export const auth = { session: () => webAuth.session<{ id: string; firstName: string; lastName: string; phone: string; country?: string }>(), logout: webAuth.logout };

export const fleets = {
  mine: () => api<unknown>("/fleets/mine").then((d) => items<Fleet>(d)),
  get: (id: string) => api<Fleet>(`/fleets/${id}`),
  create: (data: { name: string; market: "NG" | "US"; legalName: string; registrationNumber: string; address: string; email?: string }) => api<Fleet>("/fleets", { method: "POST", idempotent: true, body: body(data) }),
  update: (id: string, patch: Partial<Pick<Fleet, "name" | "legalName" | "registrationNumber" | "address" | "phone" | "email" | "description">>) => api<Fleet>(`/fleets/${id}`, { method: "PATCH", body: body(patch) }),
  overview: (id: string) => api<Overview>(`/fleets/${id}/overview`),
  alerts: (id: string) => api<unknown>(`/fleets/${id}/alerts`).then((d) => items<Alert>(d)),
  team: (id: string) => api<unknown>(`/fleets/${id}/team`).then((d) => items<TeamMember>(d)),
  inviteTeam: (id: string, phone: string, role: FleetRole) => api<unknown>(`/fleets/${id}/team/invites`, { method: "POST", idempotent: true, body: body({ phone, role }) }),
  updateTeam: (id: string, memberId: string, role: FleetRole) => api<unknown>(`/fleets/${id}/team/${memberId}`, { method: "PATCH", body: body({ role }) }),
  removeTeam: (id: string, memberId: string) => api<unknown>(`/fleets/${id}/team/${memberId}`, { method: "DELETE" }),
  audit: (id: string) => api<unknown>(`/fleets/${id}/audit`).then((d) => items<AuditRow>(d)),
  invites: (id: string, status?: string) => api<unknown>(`/fleets/${id}/invites${status ? `?status=${status}` : ""}`).then((d) => items<Invite>(d)),
  inviteDriver: (id: string, phone: string) => api<Invite>(`/fleets/${id}/invites`, { method: "POST", idempotent: true, body: body({ phone }) }),
  revokeInvite: (id: string, inviteId: string) => api<unknown>(`/fleets/${id}/invites/${inviteId}/revoke`, { method: "POST", idempotent: true }),
  drivers: (id: string, q: { status?: string; q?: string } = {}) => api<unknown>(`/fleets/${id}/drivers?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`).then((d) => items<FleetDriver>(d)),
  driver: (id: string, driverId: string) => api<FleetDriverDetail>(`/fleets/${id}/drivers/${driverId}`),
  driverAction: (id: string, driverId: string, action: "suspend" | "resume" | "end", reason: string) => api<{ driverId: string; status: string }>(`/fleets/${id}/drivers/${driverId}/${action}`, { method: "POST", idempotent: true, body: body({ reason }) }),
  setSplit: (id: string, driverId: string, driverPercent: number, fleetPercent: number, effectiveFrom: string) => api<unknown>(`/fleets/${id}/drivers/${driverId}/split-override`, { method: "PUT", body: body({ driverPercent, fleetPercent, effectiveFrom }) }),
  clearSplit: (id: string, driverId: string) => api<unknown>(`/fleets/${id}/drivers/${driverId}/split-override`, { method: "DELETE" }),
  vehicles: (id: string) => api<unknown>(`/fleets/${id}/vehicles`).then((d) => items<Vehicle>(d)),
  vehicle: (id: string, vehicleId: string) => api<Vehicle>(`/fleets/${id}/vehicles/${vehicleId}`),
  documentTypes: (market: string) => api<DocumentTypes>(`/fleets/document-types?market=${market === "US" ? "US" : "NG"}`),
  addVehicle: (id: string, v: { make: string; model: string; plateNumber: string; year?: number; colour?: string; vehicleType?: VehicleType }) => api<Vehicle>(`/fleets/${id}/vehicles`, { method: "POST", idempotent: true, body: body(v) }),
  updateVehicle: (id: string, vehicleId: string, v: Partial<Pick<Vehicle, "make" | "model" | "year" | "colour" | "plateNumber" | "vehicleType">>) => api<Vehicle>(`/fleets/${id}/vehicles/${vehicleId}`, { method: "PATCH", body: body(v) }),
  addDocument: (id: string, vehicleId: string, doc: { type: string; uploadId: string; expiresAt?: string }) => api<unknown>(`/fleets/${id}/vehicles/${vehicleId}/documents`, { method: "POST", idempotent: true, body: body(doc) }),
  vehicleAction: (id: string, vehicleId: string, action: "retire" | "reactivate") => api<unknown>(`/fleets/${id}/vehicles/${vehicleId}/${action}`, { method: "POST", idempotent: true }),
  assignments: (id: string, q: { driverId?: string; vehicleId?: string } = {}) => api<unknown>(`/fleets/${id}/assignments?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`).then((d) => items<Assignment>(d)),
  assign: (id: string, driverId: string, vehicleId: string, startsAt?: string) => api<Assignment>(`/fleets/${id}/assignments`, { method: "POST", idempotent: true, body: body({ driverId, vehicleId, startsAt }) }),
  endAssignment: (id: string, assignmentId: string) => api<unknown>(`/fleets/${id}/assignments/${assignmentId}/end`, { method: "POST", idempotent: true }),
  settlement: (id: string) => api<Settlement>(`/fleets/${id}/settlement`),
  changeSettlement: (id: string, change: { mode?: string; defaultSplit?: { driverPercent: number; fleetPercent: number }; effectiveFrom: string }) => api<unknown>(`/fleets/${id}/settlement/changes`, { method: "POST", idempotent: true, body: body(change) }),
  earnings: (id: string, q: { from?: string; to?: string; driverId?: string } = {}) => api<Earnings>(`/fleets/${id}/earnings?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`),
  trips: (id: string, q: { status?: string; driverId?: string } = {}) => api<unknown>(`/fleets/${id}/trips?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`).then((d) => items<Trip>(d)),
  trip: (id: string, rideId: string) => api<TripDetail>(`/fleets/${id}/trips/${rideId}`),
  issues: (id: string) => api<unknown>(`/fleets/${id}/issues`).then((d) => items<Issue>(d)),
  reportIssue: (id: string, data: { kind: IssueKind; title: string; description?: string; vehicleId?: string; driverId?: string }) => api<Issue>(`/fleets/${id}/issues`, { method: "POST", idempotent: true, body: body(data) }),
  issueStatus: (id: string, issueId: string, status: "triaged" | "in_progress" | "resolution_submitted" | "resolved" | "reopen", note?: string) => api<Issue>(`/fleets/${id}/issues/${issueId}/status`, { method: "POST", idempotent: true, body: body({ status, note: note || undefined }) }),
};

export const reportHref = (fleetId: string, type: "earnings" | "trips" | "drivers", from?: string, to?: string) =>
  `/api/fleet/download/fleets/${fleetId}/reports/${type}${from || to ? `?${new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) })}` : ""}`;

/** What each fleet role can do (the API enforces the same). */
export const fleetCan = (role: FleetRole, area: "manage" | "money" | "team" | "settings") =>
  role === "owner" || (area === "manage" && role === "operations") || (area === "money" && role === "finance");
export const approved = (f: Fleet) => f.verificationStatus === "approved";

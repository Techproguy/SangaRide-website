// Client data layer for the live fleet portal (board #287). Shapes follow the live API where staging
// has data (fleet, team, settlement, overview, earnings totals, audit); list items are read
// defensively until a verified test fleet with drivers and vehicles exists.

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
export type Vehicle = { id: string; make: string; model: string; plateNumber: string; year?: number | null; colour?: string | null; status?: string; eligible?: boolean; eligibility?: string; assignedDriver?: { id: string; name?: string } | null; documents?: { type: string; label?: string; status?: string; expiresAt?: string | null; required?: boolean }[]; documentState?: string };
export type FleetDriver = { id: string; driverId?: string; name?: string; displayName?: string; phone?: string; status?: string; relationshipStatus?: string; online?: boolean; eligible?: boolean; assignedVehicle?: { id: string; plateNumber?: string; make?: string; model?: string } | null; split?: { driverPercent: number; fleetPercent: number; override?: boolean } | null; effectiveSplit?: { driverPercent: number; fleetPercent: number; source?: string } | null; joinedAt?: string | null };
export type Invite = { id: string; phone: string; status: string; createdAt?: string; expiresAt?: string | null };
export type Assignment = { id: string; driverId: string; vehicleId: string; driver?: { name?: string } | null; vehicle?: { plateNumber?: string } | null; startsAt?: string; endedAt?: string | null; status?: string };
export type EarningsRow = { rideId?: string; reference?: string; at?: string; completedAt?: string; driver?: { name?: string } | null; vehicle?: { plateNumber?: string } | null; fare: number; sangaCommission: number; postCommission: number; driverAmount?: number | null; fleetAmount?: number | null; settlementState?: string };
export type Earnings = { totals: { trips: number; fare: number; sangaCommission: number; postCommission: number; driverAmount: number; fleetAmount: number }; items: EarningsRow[]; nextCursor: string | null };
export type Trip = { id: string; reference?: string; ref?: string; status: string; driver?: { name?: string } | null; vehicle?: { plateNumber?: string } | null; pickupAddress?: string | null; dropoffAddress?: string | null; fare?: number | null; createdAt?: string; completedAt?: string | null };
export type Alert = { id?: string; type: string; message?: string; title?: string; severity?: string; target?: { kind: string; id: string } | null; vehicleId?: string; driverId?: string; dueAt?: string | null };
export type Issue = { id: string; title: string; description?: string | null; status: string; category?: string; vehicleId?: string | null; driverId?: string | null; createdAt?: string };
export type AuditRow = { id: string; actorUserId?: string; action: string; subjectType?: string; subjectId?: string; detail?: Record<string, unknown> | null; createdAt: string };

export const auth = { session: () => webAuth.session<{ id: string; firstName: string; lastName: string; phone: string; country?: string }>(), logout: webAuth.logout };

export const fleets = {
  mine: () => api<unknown>("/fleets/mine").then((d) => items<Fleet>(d)),
  get: (id: string) => api<Fleet>(`/fleets/${id}`),
  create: (data: { name: string; legalName: string; registrationNumber: string; address: string; description?: string }) => api<Fleet>("/fleets", { method: "POST", idempotent: true, body: body(data) }),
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
  driver: (id: string, driverId: string) => api<FleetDriver & Record<string, unknown>>(`/fleets/${id}/drivers/${driverId}`),
  driverAction: (id: string, driverId: string, action: "suspend" | "resume" | "end", reason?: string) => api<unknown>(`/fleets/${id}/drivers/${driverId}/${action}`, { method: "POST", idempotent: true, body: body({ reason: reason || undefined }) }),
  setSplit: (id: string, driverId: string, driverPercent: number, fleetPercent: number, effectiveFrom: string) => api<unknown>(`/fleets/${id}/drivers/${driverId}/split-override`, { method: "PUT", body: body({ driverPercent, fleetPercent, effectiveFrom }) }),
  clearSplit: (id: string, driverId: string) => api<unknown>(`/fleets/${id}/drivers/${driverId}/split-override`, { method: "DELETE" }),
  vehicles: (id: string) => api<unknown>(`/fleets/${id}/vehicles`).then((d) => items<Vehicle>(d)),
  vehicle: (id: string, vehicleId: string) => api<Vehicle>(`/fleets/${id}/vehicles/${vehicleId}`),
  addVehicle: (id: string, v: { make: string; model: string; plateNumber: string; year?: number; colour?: string }) => api<Vehicle>(`/fleets/${id}/vehicles`, { method: "POST", idempotent: true, body: body(v) }),
  updateVehicle: (id: string, vehicleId: string, v: Partial<Vehicle>) => api<Vehicle>(`/fleets/${id}/vehicles/${vehicleId}`, { method: "PATCH", body: body(v) }),
  addDocument: (id: string, vehicleId: string, doc: { type: string; uploadId: string; expiresAt?: string }) => api<unknown>(`/fleets/${id}/vehicles/${vehicleId}/documents`, { method: "POST", idempotent: true, body: body(doc) }),
  vehicleAction: (id: string, vehicleId: string, action: "retire" | "reactivate") => api<unknown>(`/fleets/${id}/vehicles/${vehicleId}/${action}`, { method: "POST", idempotent: true }),
  assignments: (id: string, q: { driverId?: string; vehicleId?: string } = {}) => api<unknown>(`/fleets/${id}/assignments?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`).then((d) => items<Assignment>(d)),
  assign: (id: string, driverId: string, vehicleId: string, startsAt?: string) => api<Assignment>(`/fleets/${id}/assignments`, { method: "POST", idempotent: true, body: body({ driverId, vehicleId, startsAt }) }),
  endAssignment: (id: string, assignmentId: string) => api<unknown>(`/fleets/${id}/assignments/${assignmentId}/end`, { method: "POST", idempotent: true }),
  settlement: (id: string) => api<Settlement>(`/fleets/${id}/settlement`),
  changeSettlement: (id: string, change: { mode?: string; defaultSplit?: { driverPercent: number; fleetPercent: number }; effectiveFrom: string }) => api<unknown>(`/fleets/${id}/settlement/changes`, { method: "POST", idempotent: true, body: body(change) }),
  earnings: (id: string, q: { from?: string; to?: string; driverId?: string } = {}) => api<Earnings>(`/fleets/${id}/earnings?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`),
  trips: (id: string, q: { status?: string; driverId?: string } = {}) => api<unknown>(`/fleets/${id}/trips?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`).then((d) => items<Trip>(d)),
  trip: (id: string, rideId: string) => api<Trip & { timeline?: { key: string; title: string; at?: string | null }[] }>(`/fleets/${id}/trips/${rideId}`),
  issues: (id: string) => api<unknown>(`/fleets/${id}/issues`).then((d) => items<Issue>(d)),
  reportIssue: (id: string, data: { title: string; description?: string; vehicleId?: string; driverId?: string }) => api<Issue>(`/fleets/${id}/issues`, { method: "POST", idempotent: true, body: body(data) }),
  issueStatus: (id: string, issueId: string, status: string) => api<unknown>(`/fleets/${id}/issues/${issueId}/status`, { method: "POST", idempotent: true, body: body({ status }) }),
};

export const reportHref = (fleetId: string, type: "earnings" | "trips" | "drivers", from?: string, to?: string) =>
  `/api/fleet/download/fleets/${fleetId}/reports/${type}${from || to ? `?${new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) })}` : ""}`;

/** What each fleet role can do (the API enforces the same). */
export const fleetCan = (role: FleetRole, area: "manage" | "money" | "team" | "settings") =>
  role === "owner" || (area === "manage" && role === "operations") || (area === "money" && role === "finance");
export const approved = (f: Fleet) => f.verificationStatus === "approved";

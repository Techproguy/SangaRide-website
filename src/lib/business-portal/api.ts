// Client-side data layer for the Business portal. Types follow the live Sanga Ride API responses
// (read 30 Nov 2026). A business is a group with kind "business" (`/groups`), the same model the
// rider app uses, so the portal and the app always edit the same records.

export type Permissions = { bookRides: boolean; bookForOthers: boolean; useWallet: boolean; viewHistory: boolean };
export type OverLimitAction = "block" | "ask_approval" | "own_wallet";
export type Role = "owner" | "admin" | "member";

export type Member = {
  id: string;
  userId: string | null;
  status: "active" | "invited" | string;
  role: Role | string;
  relation: string | null;
  roleTitle?: string | null;
  name: string;
  user: { firstName?: string; lastName?: string; phone?: string; photoUrl?: string | null } | null;
  permissions: Permissions;
  monthlySpendLimit: number | null;
  overLimitAction: OverLimitAction;
  joinedAt?: string | null;
  invitedAt?: string | null;
  phone?: string | null;
};

export type GroupSummary = { id: string; kind: "family" | "business"; name: string; role: Role | string; membersCount: number; walletBalance: number };
export type PendingInvite = { id: string; groupId: string; groupName?: string; kind?: string; token?: string };

export type GroupDetail = {
  id: string;
  kind: "family" | "business";
  name: string;
  role: Role | string;
  inviteCode: string | null;
  me: { role: Role | string; permissions: Permissions; monthlySpendLimit: number | null; overLimitAction: OverLimitAction };
  wallet: { balance: number };
  members: Member[];
  recentRides?: GroupRide[];
  company?: { rcNumber?: string | null; address?: string | null; policyAllowedClasses?: string[] } | null;
};

export type GroupRide = {
  id: string;
  ref: string;
  status: string;
  kind: string;
  bookedFor: string;
  riderId: string;
  memberName?: string | null;
  member?: { id: string; name: string } | null;
  purpose?: string | null;
  business?: { purpose?: string; details?: string } | null;
  pickupAddress: string | null;
  dropoffAddress: string | null;
  fare: number | null;
  paymentMethod: string | null;
  scheduledFor: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type Wallet = { balance: number; outstandingBalance: number; currency: string; ownerType: string; recentTransactions: Transaction[] };
export type Transaction = { id: string; type?: string; kind?: string; direction?: "credit" | "debit"; amount: number; currency?: string; description?: string; title?: string; status?: string; reference?: string; createdAt: string; rideId?: string | null };
export type TopUp = { id: string; status: string; amount?: number; method?: string; reference?: string; instructions?: string; authorizationUrl?: string; expiresAt?: string; createdAt?: string; action?: { type?: string; message?: string } };
export type Approval = { id: string; status: string; amount?: number; fare?: number; memberName?: string; member?: { id: string; name: string }; requestedAt?: string; createdAt?: string; pickupAddress?: string; dropoffAddress?: string; reason?: string; purpose?: string };
export type Me = { id: string; firstName: string; lastName: string; phone: string; email?: string; country?: "NG" | "US" | string };
export type RideClass = { id: string; code: string; name: string; tagline: string; seatsMin: number; seatsMax: number; available: boolean };
export type Receipt = { reference?: string; lines?: { code: string; label: string; amount: number }[]; adjustments?: { label: string; amount: number }[]; totalPaid?: number; payment?: { method?: string; status?: string; display?: string; paidAt?: string }; driver?: { name?: string }; vehicle?: { make?: string; model?: string; plate?: string }; distance?: unknown; duration?: unknown };
export type Place = { id: string; name: string; address: string; latitude: number; longitude: number };

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

const friendly: Record<string, string> = {
  signed_out: "Your session ended. Sign in again.",
  session_expired: "Your session ended. Sign in again.",
  service_unavailable: "Sanga Ride is temporarily unavailable. Try again in a moment.",
  too_many_requests: "Too many attempts. Wait a few minutes and try again.",
  not_allowed: "You don't have permission to do that.",
  no_wallet_access: "You don't have access to the company wallet.",
};

async function send(url: string, init?: RequestInit & { idempotent?: boolean }, key?: string) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init?.body) headers["Content-Type"] = "application/json";
  if (key) headers["Idempotency-Key"] = key;
  try {
    return await fetch(url, { ...init, headers: { ...headers, ...(init?.headers as Record<string, string>) }, cache: "no-store" });
  } catch {
    throw new ApiError(0, "offline", "We couldn't reach Sanga Ride. Check your connection and try again.");
  }
}

// One renewal at a time for the whole page: parallel calls that find the session expired wait for
// the same /api/auth/session request, then retry once.
let renewing: Promise<boolean> | null = null;
export function renewSession() {
  renewing ??= fetch("/api/auth/session", { cache: "no-store" }).then((r) => r.ok).catch(() => false).finally(() => { renewing = null; });
  return renewing;
}

async function request<T>(url: string, init?: RequestInit & { idempotent?: boolean }): Promise<T> {
  const key = init?.idempotent ? crypto.randomUUID() : undefined;
  let res = await send(url, init, key);
  if (res.status === 401 && url.includes("/proxy/")) {
    const peek = await res.clone().json().catch(() => null);
    if (peek?.code === "session_expired" && (await renewSession())) res = await send(url, init, key);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    const code = json?.code ?? `http_${res.status}`;
    throw new ApiError(res.status, code === "session_expired" ? "signed_out" : code, friendly[code] ?? json?.message ?? "Something went wrong. Try again.");
  }
  return (json?.data ?? json) as T;
}

const api = <T>(path: string, init?: RequestInit & { idempotent?: boolean }) => request<T>(`/api/business/proxy${path}`, init);
const body = (data: unknown) => JSON.stringify(data);

export const auth = {
  session: () => request<Me>("/api/auth/session"),
  requestCode: (phone: string) => request<unknown>("/api/auth/request", { method: "POST", body: body({ phone }) }),
  verify: (phone: string, code: string) => request<{ user: Me }>("/api/auth/verify", { method: "POST", body: body({ phone, code }) }),
  logout: () => request<unknown>("/api/auth/logout", { method: "POST" }),
};

export const groups = {
  list: () => api<{ groups: GroupSummary[]; invites: PendingInvite[] }>("/groups"),
  get: (id: string) => api<GroupDetail>(`/groups/${id}`),
  create: (data: { name: string; rcNumber?: string; address?: string }) =>
    api<GroupDetail>("/groups", { method: "POST", idempotent: true, body: body({ kind: "business", name: data.name, role: "owner", company: { rcNumber: data.rcNumber || undefined, address: data.address || undefined } }) }),
  invite: (id: string, data: { phone: string; role?: string; relation?: string }) =>
    api<Member>(`/groups/${id}/invites`, { method: "POST", idempotent: true, body: body({ phone: data.phone, role: data.role, relation: data.relation ?? "Employee" }) }),
  cancelInvite: (id: string, inviteOrMemberId: string) => api<unknown>(`/groups/${id}/members/${inviteOrMemberId}`, { method: "DELETE" }),
  updateMember: (id: string, memberId: string, patch: Partial<Pick<Member, "permissions" | "monthlySpendLimit" | "overLimitAction" | "roleTitle">> & { role?: "admin" | "member" }) =>
    api<Member>(`/groups/${id}/members/${memberId}`, { method: "PATCH", body: body(patch) }),
  removeMember: (id: string, memberId: string) => api<unknown>(`/groups/${id}/members/${memberId}`, { method: "DELETE" }),
  rides: (id: string, q: { page?: number; limit?: number; status?: string; memberId?: string } = {}) => {
    const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)]));
    return api<{ rides: GroupRide[]; meta?: { total?: number; page?: number; totalPages?: number; hasMore?: boolean } }>(`/groups/${id}/rides?${s}`);
  },
  approvals: (id: string) => api<{ approvals: Approval[] }>(`/groups/${id}/approvals`),
  approve: (id: string, approvalId: string) => api<unknown>(`/groups/${id}/approvals/${approvalId}/approve`, { method: "POST", idempotent: true }),
  decline: (id: string, approvalId: string) => api<unknown>(`/groups/${id}/approvals/${approvalId}/decline`, { method: "POST", idempotent: true }),
  wallet: (id: string) => api<Wallet>(`/groups/${id}/wallet`),
  transactions: (id: string, page = 1, limit = 50) => api<{ transactions: Transaction[]; meta?: { totalPages?: number; hasMore?: boolean } }>(`/groups/${id}/wallet/transactions?page=${page}&limit=${limit}`),
  topUps: (id: string) => api<{ topUps: TopUp[] }>(`/groups/${id}/wallet/topups`),
  topUp: (id: string, amount: number) => api<TopUp>(`/groups/${id}/wallet/topup`, { method: "POST", idempotent: true, body: body({ amount }) }),
  topUpStatus: (id: string, topUpId: string) => api<TopUp>(`/groups/${id}/wallet/topups/${topUpId}`),
};

export const rides = {
  classes: () => api<RideClass[] | { classes: RideClass[] }>("/ride-classes").then((d) => (Array.isArray(d) ? d : d.classes ?? [])),
  get: (id: string) => api<Record<string, unknown>>(`/rides/${id}`),
  receipt: (id: string) => api<Receipt>(`/rides/${id}/receipt`),
  estimate: (data: unknown) => api<Record<string, unknown>>("/rides/estimate", { method: "POST", body: body(data) }),
  create: (data: unknown) => api<Record<string, unknown>>("/rides", { method: "POST", idempotent: true, body: body(data) }),
  addPassenger: (data: { fullName: string; phone: string }) => api<{ id: string }>("/rides/passengers", { method: "POST", body: body(data) }),
  verifyPassenger: (id: string, code: string) => api<unknown>(`/rides/passengers/${id}/otp/verify`, { method: "POST", body: body({ code }) }),
};

export const misc = {
  airports: () => api<{ airports: { id: string; iata: string; name: string; city: string; coordinates: { lat: number; lng: number }; terminals: { id: string; name: string }[] }[] }>("/airports"),
  savedPlaces: () => api<unknown>("/places"),
  searchPlaces: (q: string, region: string) => request<{ places: Place[] }>(`/api/places?q=${encodeURIComponent(q)}&region=${region}`),
  issues: () => api<unknown>("/issues"),
  issueCategories: () => api<{ code: string; title: string; subtitle: string }[]>("/issues/categories"),
  createIssue: (category: string) => api<unknown>("/issues", { method: "POST", idempotent: true, body: body({ category }) }),
  notificationPrefs: () => api<unknown>("/notifications/preferences"),
};

/** Members who have joined (not pending invitations). */
export const activeMembers = (g: GroupDetail) => g.members.filter((m) => m.status !== "invited");
export const pendingInvites = (g: GroupDetail) => g.members.filter((m) => m.status === "invited");
export const canManage = (g: GroupDetail) => g.me.role === "admin" || g.me.role === "owner";
export const memberName = (m: Member) => m.name || [m.user?.firstName, m.user?.lastName].filter(Boolean).join(" ") || m.user?.phone || m.phone || "Invited member";

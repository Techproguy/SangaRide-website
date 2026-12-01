// Server-only. The API routes Sanga for Business may call through /api/business/proxy, by method.
// Anything else is refused, so a signed-in session can't be used to reach the rest of the API here.
import { idPattern } from "@/lib/web-session/server";

const id = idPattern;

export const businessAllow: Record<string, RegExp[]> = {
  GET: [
    /^\/auth\/me$/,
    /^\/auth\/config$/,
    /^\/config$/,
    /^\/groups$/,
    new RegExp(`^/groups/${id}$`),
    new RegExp(`^/groups/${id}/(wallet|wallet/transactions|wallet/topups|rides|approvals|audit)$`),
    new RegExp(`^/groups/${id}/statements/\\d{4}(-\\d{2})?$`),
    /^\/groups\/defaults$/,
    new RegExp(`^/groups/${id}/wallet/(transactions|topups)/${id}$`),
    new RegExp(`^/approvals/${id}$`),
    /^\/ride-classes$/,
    new RegExp(`^/rides/${id}$`),
    new RegExp(`^/rides/${id}/receipt$`),
    /^\/airports$/,
    /^\/places$/,
    /^\/places\/recent$/,
    /^\/issues$/,
    /^\/issues\/categories$/,
    new RegExp(`^/issues/${id}$`),
    /^\/support\/home$/,
    /^\/notifications\/preferences$/,
  ],
  POST: [
    /^\/groups$/,
    new RegExp(`^/groups/${id}/invites$`),
    new RegExp(`^/groups/${id}/invites/${id}/cancel$`),
    new RegExp(`^/groups/${id}/wallet/topup$`),
    new RegExp(`^/groups/${id}/verification$`),
    new RegExp(`^/groups/${id}/approvals/${id}/(approve|decline)$`),
    /^\/rides\/estimate$/,
    /^\/rides$/,
    /^\/rides\/passengers$/,
    new RegExp(`^/rides/passengers/${id}/otp/(verify|resend)$`),
    new RegExp(`^/rides/${id}/receipt/share$`),
    /^\/issues$/,
  ],
  PATCH: [new RegExp(`^/groups/${id}$`), new RegExp(`^/groups/${id}/members/${id}$`), /^\/notifications\/preferences$/],
  DELETE: [new RegExp(`^/groups/${id}/members/${id}$`), new RegExp(`^/groups/${id}/invites/${id}$`)],
};

// Server-only. API routes the live fleet portal may call through /api/fleet/proxy, by method.
import { idPattern } from "@/lib/web-session/server";

const id = idPattern;
const f = (rest = "") => new RegExp(`^/fleets/${id}${rest}$`);

export const fleetAllow: Record<string, RegExp[]> = {
  GET: [
    /^\/fleets\/mine$/, /^\/fleets\/document-types$/, /^\/config$/, /^\/auth\/me$/,
    f(), f("/team"), f("/audit"), f("/invites"), f("/drivers"), f(`/drivers/${id}`), f("/vehicles"), f(`/vehicles/${id}`),
    f("/assignments"), f("/settlement"), f("/earnings"), f("/overview"), f("/trips"), f(`/trips/${id}`), f("/alerts"), f("/issues"),
  ],
  POST: [
    /^\/fleets$/,
    f("/team/invites"), f("/invites"), f(`/invites/${id}/revoke`),
    f(`/drivers/${id}/(suspend|resume|end)`),
    f("/vehicles"), f(`/vehicles/${id}/documents`), f(`/vehicles/${id}/(retire|reactivate)`),
    f("/assignments"), f(`/assignments/${id}/end`),
    f("/settlement/changes"),
    f("/issues"), f(`/issues/${id}/status`),
  ],
  PATCH: [f(), f(`/team/${id}`), f(`/vehicles/${id}`)],
  PUT: [f(`/drivers/${id}/split-override`)],
  DELETE: [f(`/team/${id}`), f(`/drivers/${id}/split-override`)],
};

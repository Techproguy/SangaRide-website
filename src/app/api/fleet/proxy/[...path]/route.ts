import { fleetAllow } from "@/lib/fleet-live/server";
import { forward } from "@/lib/web-session/server";

// Fleet portal calls to the API, limited to the fleet allowlist.
async function handler(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await ctx.params).path, fleetAllow);
}

export { handler as GET, handler as POST, handler as PATCH, handler as PUT, handler as DELETE };

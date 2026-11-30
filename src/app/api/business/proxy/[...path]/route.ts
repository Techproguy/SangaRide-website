import { businessAllow } from "@/lib/business-portal/server";
import { forward } from "@/lib/web-session/server";

// Sanga for Business calls to the API, limited to the business allowlist.
async function handler(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await ctx.params).path, businessAllow);
}

export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };

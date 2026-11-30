import { riderAllow } from "@/lib/rider-web/server";
import { forward } from "@/lib/web-session/server";

// Rider web booking calls to the API, limited to the rider allowlist.
async function handler(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await ctx.params).path, riderAllow);
}

export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };

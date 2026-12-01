import { NextResponse, type NextRequest } from "next/server";
import { isPortalPath } from "@/lib/fleet-portal-routes";
import { helpAreas, helpArticles } from "@/lib/help";
import { isBusinessPortalPath } from "@/lib/business-portal/routes";
import { isRiderPath } from "@/lib/rider-web/routes";
import { isFleetPath } from "@/lib/fleet-live/routes";

// Reject unknown preview routes before Partial Prerendering sends HTTP headers.
// This is routing validation, not authentication or an authorization boundary.
const helpPages = new Set([
  "", "articles", "contact", "requests", "app",
  ...helpAreas.map((a) => a.id),
  ...helpArticles.map((a) => `articles/${a.slug}`),
]);

function notFoundPage(message: string, back: { href: string; label: string }) {
  return new NextResponse(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found — Sanga Ride</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#fafcff;color:#000d38;font:16px system-ui;text-align:center"><main style="padding:32px"><h1>Page not found</h1><p>${message}</p><a href="${back.href}" style="color:#1550f0">${back.label}</a></main></body></html>`,
    { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
  );
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/book" || request.nextUrl.pathname.startsWith("/book/")) {
    const riderPath = request.nextUrl.pathname.slice("/book".length).replace(/^\/|\/$/g, "");
    return isRiderPath(riderPath) ? NextResponse.next() : notFoundPage("This booking page does not exist.", { href: "/book", label: "Book a ride" });
  }
  if (request.nextUrl.pathname.startsWith("/business/portal")) {
    const portalPath = request.nextUrl.pathname.slice("/business/portal".length).replace(/^\/|\/$/g, "");
    return isBusinessPortalPath(portalPath) ? NextResponse.next() : notFoundPage("This business portal page does not exist.", { href: "/business/portal", label: "Go to Sanga for Business" });
  }
  if (request.nextUrl.pathname === "/fleet/portal" || request.nextUrl.pathname.startsWith("/fleet/portal/")) {
    const fleetPath = request.nextUrl.pathname.slice("/fleet/portal".length).replace(/^\/|\/$/g, "");
    return isFleetPath(fleetPath) ? NextResponse.next() : notFoundPage("This fleet portal page does not exist.", { href: "/fleet/portal", label: "Go to the fleet portal" });
  }
  if (request.nextUrl.pathname.startsWith("/help")) {
    const helpPath = request.nextUrl.pathname.slice("/help".length).replace(/^\/|\/$/g, "");
    return helpPages.has(helpPath) ? NextResponse.next() : notFoundPage("This help page does not exist.", { href: "/help", label: "Go to the Help Center" });
  }

  const path = request.nextUrl.pathname
    .slice("/fleet/preview".length)
    .replace(/^\/|\/$/g, "");
  if (isPortalPath(path)) return NextResponse.next();

  return new NextResponse(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found — Sanga Ride</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#fafcff;color:#000d38;font:16px system-ui;text-align:center"><main style="padding:32px"><h1>Page not found</h1><p>This fleet portal preview page does not exist.</p><a href="/fleet/preview/login" style="color:#1550f0">Return to the fleet portal</a></main></body></html>',
    {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}

export const config = { matcher: ["/fleet/preview/:path*", "/fleet/portal/:path*", "/help/:path*", "/business/portal/:path*", "/book", "/book/:path*"] };

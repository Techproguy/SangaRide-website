# Sanga Ride website

The public website for Sanga Ride (riders, drivers, deliveries, business and fleet), plus a fleet portal preview at `/fleet/portal`. Next.js 16 App Router, React 19, Tailwind CSS 4. Read `AGENTS.md` before changing code: this Next.js version has new conventions (for example `src/proxy.ts` instead of middleware).

## Run

```sh
npm ci
npm run dev            # http://localhost:3000
npm run lint
npm run build
npm run test:smoke     # needs a build; checks routes, 404s and assets
npm run test:preview   # fleet portal preview rules
```

## Where things live

| What | Where |
|---|---|
| Facts shared with the apps (cities, airports, documents, support, store links) | `src/lib/platform.ts` |
| Ride classes, menus, footer | `src/lib/content.ts` |
| Page copy per area | `src/lib/{drive,safety,help,business,fleet,about}.ts` |
| Legal documents (copied from the API) | `src/content/legal/*.json`, refreshed with `node scripts/sync-legal.mjs` |
| Cookies policy (the website's own) | `src/app/legal/cookies/page.tsx` |
| Country choice (Nigeria / United States), shared and remembered | `src/components/Market.tsx` |
| Unknown help and portal addresses answer 404 | `src/proxy.ts` |

## Rider web booking (`/book`)

Book rides and deliveries on the web with the same Sanga Ride account as the app, on the **live API** through `src/app/api/rider/proxy/[...path]` (allowlist in `src/lib/rider-web/server.ts`).

- **Book:** pickup, stops, drop-off (saved places, recent trips, airports; address search with `GOOGLE_MAPS_API_KEY`), now or scheduled, for yourself or someone else (their phone is verified with a code and they get a secure trip link), a live price for every ride class with the server's fare breakdown, wallet or cash.
- **Trip:** finding drivers, choosing an offer and confirming within the hold window, driver on the way, **Match Check before the Trip PIN**, on trip, payment, receipt and rating. Share the trip and SOS (alerts emergency contacts and the safety team).
- **Deliver:** package, recipient, a price per delivery option, then tracking on the trip screen.
- **Account:** activity with receipts, issue reports and lost items; wallet and top-up; emergency contacts; help; profile and saved places.
- **Not yet:** a live map (needs a Maps JavaScript key and CSP update), favourite drivers (no API), prices before sign-in (the API's estimate needs a session).

## Secure links (no account needed)

- `/r/receipts/[token]`: a shared receipt (printable). `/t/[token]`: follow a shared trip; it says plainly whether the location is live or stale. `/sos/[token]`: an emergency contact follows an active SOS. `/track`: paste a tracking link or code.
- Read through `src/app/api/public/[...path]`, which reaches only the API's public token routes (`/public/trips`, `/track/sos`, `/r/receipts`), GET only and rate-limited. Pages are noindex and read the token on the client, so nothing is prerendered or cached.
- Rider web turns the API's share links (which point at the API and answer JSON) into these pages. The backend should generate them on the website's domain.
- Waiting on the backend: the passenger's own link for a ride booked for them (Match Check and PIN from the link), the web safety handoff (SOS from the link), and delivery recipient tracking and verification.

## Fleet portal (`/fleet/portal`)

The live fleet portal on the fleet-owner API (board #287), through `src/app/api/fleet/proxy` (allowlist in `src/lib/fleet-live/server.ts`) and `/api/fleet/download` for CSV reports.

- Sign in (same account as the apps), apply as a fleet partner (Sanga verifies the fleet), then: overview and alerts, drivers (invite by phone, accepted in the driver app; suspend, resume, end; per-driver split overrides), vehicles (add, documents with expiry, retire/reactivate), assignments, trips, earnings (commission first, then driver/fleet shares; fleet-managed shows proceeds only), settlement (mode and default split, scheduled prospectively), issues, team (owner, operations, finance, viewer), CSV reports, fleet details, audit log.
- Before verification, inviting drivers and adding vehicles are locked (the API answers `fleet_not_approved`).
- Not yet: fleet payouts (waiting on the payout-rail decision).
- The earlier Figma-based preview on sample data now lives at `/fleet/preview` as a design reference.

## Sanga for Business portal (`/business/portal`)

A web portal for business admins on the **live Sanga Ride API**. A business is a group with `kind: business` (`/groups`), the same model the rider app uses, so the portal and the app edit the same records.

- **Sign-in:** phone + one-time code (same account as the rider app), shared with rider web booking: `src/app/api/auth/*` and `src/lib/web-session/server.ts`. Tokens are kept in two httpOnly, SameSite=Strict cookies scoped to `/api` and never reach the browser. Sessions are renewed only in `/api/auth/session`; the browser renews once and retries, so parallel calls never race.
- **API access:** every call goes through `src/app/api/business/proxy/[...path]`, which only forwards an allowlist of routes and methods (`src/lib/business-portal/server.ts`). This also avoids the API's CORS list, which doesn't include the website.
- **Protection:** state-changing requests must be same-origin JSON; code requests are limited per visitor (5 per 10 min) and per phone (3 per 10 min); address search requires a session the API confirms. The limits are per server instance; for a hard global limit add a shared store (e.g. Vercel KV/Upstash). Site-wide security headers are set in `next.config.ts`.
- **Live today:** create a business, overview, people (invite by phone or CSV, roles, permissions, monthly limits, over-limit action, remove), approvals, company wallet (top-up, transactions), business ride history with filters, ride receipts, booking a business ride for yourself, CSV exports, support reports.
- **Shown as "Coming soon"** (the API doesn't serve them yet): company-paid rides for guests or other members, per-person ride rules, purpose list and cost centres, statements and tax invoices, business verification, audit log, business notifications.

| Env var | Default | Purpose |
|---|---|---|
| `SANGA_API_BASE` | `https://api-staging.sangaride.com` | Sanga Ride API the portal talks to |
| `GOOGLE_MAPS_API_KEY` | none | Server-side key with the Places API, for address search when booking. Without it, booking offers airports only |
| `TRUSTED_EDGE_SECRET` | none | Shared secret from the backend team (send privately). Sent as `X-Sanga-Edge-Secret` with the visitor's IP in `X-Forwarded-For`. **Required for real sign-ins:** without it the API refuses to send codes to anyone but QA numbers (App Check, board #303), and the site shows "signing in isn't available" |
| `TRUSTED_EDGE_HEADER` | `X-Sanga-Edge-Secret` | Only if the backend renames the header |

## Keeping the site in line with the apps

The Sanga Ride API and the rider and driver apps are the source of truth. When they change (a new city, document, support channel or store listing), update `src/lib/platform.ts`; when the legal documents change, run the sync script and commit the result. The site never quotes prices: the apps show the live price before anyone books.

The Business page demos and the fleet preview at `/fleet/preview` run on sample data only. More detail: `docs/codebase-index.md` and `docs/fleet-portal.md`.

## Deploy

Hosted on Vercel at https://sanga-ride-website.vercel.app. Set `NEXT_PUBLIC_SITE_URL` to the production domain once it is connected, so the sitemap and robots file use it.

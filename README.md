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

## Keeping the site in line with the apps

The Sanga Ride API and the rider and driver apps are the source of truth. When they change (a new city, document, support channel or store listing), update `src/lib/platform.ts`; when the legal documents change, run the sync script and commit the result. The site never quotes prices: the apps show the live price before anyone books.

The fleet portal and the Business page demos run on sample data only. More detail: `docs/codebase-index.md` and `docs/fleet-portal.md`.

## Deploy

Hosted on Vercel at https://sanga-ride-website.vercel.app. Set `NEXT_PUBLIC_SITE_URL` to the production domain once it is connected, so the sitemap and robots file use it.

// Copies the legal documents the apps link to (served by the Sanga Ride API at /legal/{doc}) into
// src/content/legal/, so the website shows the same text without depending on the API at runtime.
//
//   node scripts/sync-legal.mjs                       # from the staging API
//   LEGAL_SOURCE=https://api.sangaride.com node scripts/sync-legal.mjs
//
// Run it whenever the documents change (the apps' /config legal.termsVersion moves), then commit.
// The cookies policy is the website's own and lives in src/app/legal/cookies, not here.

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const source = process.env.LEGAL_SOURCE ?? "https://api-staging.sangaride.com";
const docs = ["terms", "privacy", "driver-agreement", "community-guidelines"];
const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "content", "legal");

const decode = (s) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&ldquo;|&rdquo;/g, '"').replace(/&rsquo;/g, "’").replace(/&mdash;/g, "—").replace(/&middot;/g, "·");

await mkdir(outDir, { recursive: true });

for (const doc of docs) {
  const url = `${source}/legal/${doc}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  const html = await res.text();

  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  const title = main?.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const updated = main?.match(/<p class="updated">\s*Last updated:\s*([^<]+)<\/p>/i)?.[1];
  if (!main || !title || !updated) throw new Error(`${url}: unexpected document shape`);

  if (/<script|on[a-z]+=|javascript:/i.test(main)) throw new Error(`${url}: refusing active content`);

  const body = main
    .replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, "")
    .replace(/<p class="updated">[\s\S]*?<\/p>/i, "")
    .replace(/\n\s+/g, "\n")
    .trim();

  const record = { doc, title: decode(title.trim()), updated: updated.trim(), source: url, syncedAt: new Date().toISOString().slice(0, 10), html: body };
  await writeFile(join(outDir, `${doc}.json`), `${JSON.stringify(record, null, 2)}\n`);
  console.log(`${doc}: "${record.title}", updated ${record.updated}`);
}

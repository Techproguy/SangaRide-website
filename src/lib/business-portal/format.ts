// Formatting for the portals. The API sends money in major units (e.g. 6150 = ₦6,150) with an ISO
// `currency` next to each amount. The market (from the account's country) only sets number formatting:
// every amount is NGN today, US accounts included (board #270), so amounts without a currency are NGN.

export type Market = "NG" | "US";

export const marketOf = (country?: string | null): Market => (country === "US" ? "US" : "NG");

const locale = { NG: "en-NG", US: "en-US" } as const;
/** Currency of amounts the API sends without one (all of them, today). */
export const amountCurrency = "NGN";

export function money(amount: number | null | undefined, market: Market, currency?: string) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat(locale[market], { style: "currency", currency: currency || amountCurrency, maximumFractionDigits: 2 }).format(amount);
}

export function dateTime(iso: string | null | undefined, market: Market) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(locale[market], { dateStyle: "medium", timeStyle: "short", timeZone: market === "US" ? undefined : "Africa/Lagos" }).format(new Date(iso));
}

export function date(iso: string | null | undefined, market: Market) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(locale[market], { dateStyle: "medium", timeZone: market === "US" ? undefined : "Africa/Lagos" }).format(new Date(iso));
}

export const label = (s: string | null | undefined) => (s ? (s.charAt(0).toUpperCase() + s.slice(1)).replace(/_/g, " ") : "—");

/** CSV with quoting, ready for Excel/Sheets. */
export function toCsv(rows: (string | number | null | undefined)[][]) {
  return rows.map((r) => r.map((v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(",")).join("\n");
}

export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const blob = new Blob(["﻿" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Normalises a phone typed with or without the country code. */
export function normalisePhone(raw: string, market: Market) {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (market === "NG") return `+234${digits.replace(/^0/, "")}`;
  return `+1${digits.replace(/^1/, "")}`;
}

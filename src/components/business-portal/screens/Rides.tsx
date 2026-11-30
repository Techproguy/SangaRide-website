"use client";

import { Download } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { activeMembers, canManage, groups, memberName, rides as ridesApi, type GroupRide } from "@/lib/business-portal/api";
import { dateTime, downloadCsv, label, money, type Market } from "@/lib/business-portal/format";
import { useBusiness, usePortal } from "../PortalProvider";
import { Badge, Button, Empty, ErrorNote, Field, Loading, PageHeader, Panel, Table, inputClass, portalHref, useLoad } from "../ui";

const statuses = ["", "completed", "cancelled", "in_progress", "scheduled"];

export function Rides({ scheduledOnly = false }: { scheduledOnly?: boolean }) {
  const business = useBusiness();
  const { market } = usePortal();
  const params = useSearchParams();
  const rideId = params.get("ride");
  const [status, setStatus] = useState("");
  const [memberId, setMemberId] = useState(params.get("member") ?? "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [now] = useState(() => Date.now());
  const admin = canManage(business);
  const list = useLoad(() => groups.rides(business.id, { page, limit: 25, status: status || undefined, memberId: memberId || undefined }), [business.id, page, status, memberId]);

  const rows = useMemo(() => {
    const all = list.data?.rides ?? [];
    return all.filter((r) => {
      const t = new Date(r.scheduledFor ?? r.createdAt).getTime();
      if (scheduledOnly && !(r.scheduledFor && new Date(r.scheduledFor).getTime() > now)) return false;
      if (from && t < new Date(from).getTime()) return false;
      if (to && t > new Date(to).getTime() + 86_400_000) return false;
      return true;
    });
  }, [list.data, from, to, scheduledOnly, now]);

  const selected = rideId ? (list.data?.rides ?? []).find((r) => r.id === rideId) : null;
  if (rideId) return <RideDetail rideId={rideId} row={selected ?? null} market={market} />;
  if (!admin && !business.me.permissions.viewHistory) return <Empty title="You can't see business ride history" text="Ask an admin of this business for access." />;

  return (
    <>
      <PageHeader
        title={scheduledOnly ? "Scheduled rides" : "Rides"}
        description={scheduledOnly ? "Upcoming rides booked on the business." : "Every ride booked on the business, newest first."}
        actions={<>
          {!scheduledOnly && <Button variant="secondary" href={portalHref("rides/scheduled")}>Scheduled</Button>}
          <Button variant="secondary" onClick={() => exportRides(rows, business.name, market)} disabled={!rows.length}><Download className="h-4 w-4" />Export CSV</Button>
          <Button href={portalHref("rides/book")}>Book a ride</Button>
        </>}
      />
      <Panel>
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {!scheduledOnly && (
            <Field label="Status">
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={inputClass}>
                {statuses.map((s) => <option key={s} value={s}>{s ? label(s) : "All"}</option>)}
              </select>
            </Field>
          )}
          {admin && (
            <Field label="Member">
              <select value={memberId} onChange={(e) => { setMemberId(e.target.value); setPage(1); }} className={inputClass}>
                <option value="">Everyone</option>
                {activeMembers(business).map((m) => <option key={m.id} value={m.id}>{memberName(m)}</option>)}
              </select>
            </Field>
          )}
          <Field label="From"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} /></Field>
          <Field label="To"><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} /></Field>
        </div>
        {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
          <>
            <Table head={["Ride", "Member", "Purpose", "From → to", "Fare", "Paid with", "Status", scheduledOnly ? "Pickup time" : "Date"]} empty={<Empty title={scheduledOnly ? "No upcoming rides" : "No rides match"} text={scheduledOnly ? "Scheduled business rides appear here." : "Try other filters."} />}>
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-surface">
                  <td className="px-5 py-3 font-semibold"><a className="text-brand-700 hover:underline" href={portalHref("rides", { ride: r.id })}>{r.ref}</a></td>
                  <td className="px-5 py-3">{r.memberName ?? r.member?.name ?? "—"}</td>
                  <td className="max-w-[10rem] truncate px-5 py-3 text-muted">{r.purpose ?? r.business?.purpose ?? "—"}</td>
                  <td className="max-w-[18rem] truncate px-5 py-3 text-muted">{[r.pickupAddress, r.dropoffAddress].filter(Boolean).join(" → ") || "—"}</td>
                  <td className="px-5 py-3">{money(r.fare, market)}</td>
                  <td className="px-5 py-3">{label(r.paymentMethod)}</td>
                  <td className="px-5 py-3"><Badge>{label(r.status)}</Badge></td>
                  <td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(scheduledOnly ? r.scheduledFor : r.createdAt, market)}</td>
                </tr>
              ))}
            </Table>
            {(page > 1 || list.data?.meta?.hasMore) && (
              <div className="mt-5 flex items-center justify-between">
                <Button small variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                <span className="text-xs text-muted">Page {page}{list.data?.meta?.totalPages ? ` of ${list.data.meta.totalPages}` : ""}</span>
                <Button small variant="secondary" disabled={!list.data?.meta?.hasMore} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            )}
          </>
        )}
      </Panel>
    </>
  );
}

export function exportRides(rows: GroupRide[], businessName: string, market: Market) {
  downloadCsv(`${businessName.replace(/\W+/g, "-").toLowerCase()}-rides.csv`, [
    ["Reference", "Date", "Member", "Purpose", "Pickup", "Drop-off", "Fare", "Currency", "Paid with", "Status", "Scheduled for", "Completed"],
    ...rows.map((r) => [r.ref, r.createdAt, r.memberName ?? r.member?.name ?? "", r.purpose ?? r.business?.purpose ?? "", r.pickupAddress, r.dropoffAddress, r.fare, market === "US" ? "USD" : "NGN", r.paymentMethod, r.status, r.scheduledFor, r.completedAt]),
  ]);
}

function RideDetail({ rideId, row, market }: { rideId: string; row: GroupRide | null; market: Market }) {
  const receipt = useLoad(() => ridesApi.receipt(rideId), [rideId]);
  return (
    <>
      <PageHeader title={row?.ref ?? "Ride"} description={row ? `${row.memberName ?? row.member?.name ?? ""} · ${dateTime(row.createdAt, market)}` : undefined} back={{ label: "Rides", href: portalHref("rides") }} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Trip">
          {row ? (
            <dl className="grid grid-cols-[8rem_1fr] gap-y-3 text-sm">
              <dt className="text-muted">Status</dt><dd><Badge>{label(row.status)}</Badge></dd>
              <dt className="text-muted">Pickup</dt><dd>{row.pickupAddress ?? "—"}</dd>
              <dt className="text-muted">Drop-off</dt><dd>{row.dropoffAddress ?? "—"}</dd>
              <dt className="text-muted">Purpose</dt><dd>{row.purpose ?? row.business?.purpose ?? "—"}</dd>
              <dt className="text-muted">Fare</dt><dd>{money(row.fare, market)}</dd>
              <dt className="text-muted">Paid with</dt><dd>{label(row.paymentMethod)}</dd>
              {row.scheduledFor && <><dt className="text-muted">Scheduled</dt><dd>{dateTime(row.scheduledFor, market)}</dd></>}
              {row.completedAt && <><dt className="text-muted">Completed</dt><dd>{dateTime(row.completedAt, market)}</dd></>}
            </dl>
          ) : <p className="text-sm text-muted">Open this ride from the rides list to see its details.</p>}
        </Panel>
        <Panel title="Receipt">
          {receipt.loading ? <Loading /> : receipt.error ? (
            <p className="text-sm text-muted">{receipt.error.includes("permission") || receipt.error.includes("not") ? "Receipts are available to the person who took the ride. They can share it from the app." : receipt.error}</p>
          ) : receipt.data ? (
            <div className="space-y-2 text-sm">
              {(receipt.data.lines ?? []).map((l) => <div key={l.code + l.label} className="flex justify-between"><span className="text-muted">{l.label}</span><span>{money(l.amount, market)}</span></div>)}
              {(receipt.data.adjustments ?? []).map((l) => <div key={l.label} className="flex justify-between"><span className="text-muted">{l.label}</span><span>{money(l.amount, market)}</span></div>)}
              <div className="flex justify-between border-t border-slate-100 pt-2 font-bold"><span>Total paid</span><span>{money(receipt.data.totalPaid, market)}</span></div>
              {receipt.data.payment?.display && <p className="text-xs text-muted">{receipt.data.payment.display}</p>}
              <p className="pt-2 text-xs text-muted">Receipts don&apos;t show your company&apos;s tax details yet.</p>
            </div>
          ) : null}
        </Panel>
      </div>
    </>
  );
}

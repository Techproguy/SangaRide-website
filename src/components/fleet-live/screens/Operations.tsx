"use client";

import { Download, Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { normalisePhone } from "@/components/app-ui/SignInForm";
import { Badge, Button, ComingSoon, Dialog, Empty, ErrorNote, Field, Loading, PageHeader, Panel, Stat, Table, inputClass, useLoad, useToast } from "@/components/app-ui/ui";
import { dateTime, label, money } from "@/lib/business-portal/format";
import { approved, fleetCan, fleets, reportHref, type FleetRole, type IssueKind } from "@/lib/fleet-live/api";
import { fleetHref } from "@/lib/fleet-live/routes";
import { useFleet, useFleetPortal } from "../FleetProvider";
import { useRoster } from "../useRoster";

const assignErrors: Record<string, string> = {
  driver_not_active: "That driver isn't active in your fleet.",
  driver_not_eligible: "That driver isn't eligible to work yet (documents or approval).",
  vehicle_not_eligible: "That vehicle's documents aren't valid yet.",
  assignment_overlap: "That driver or vehicle already has an assignment at that time.",
};

// ——— Assignments ———

export function Assignments() {
  const fleet = useFleet();
  const params = useSearchParams();
  const driverId = params.get("driverId") ?? undefined;
  const vehicleId = params.get("vehicleId") ?? undefined;
  const toast = useToast();
  const list = useLoad(() => fleets.assignments(fleet.id, { driverId, vehicleId }), [fleet.id, driverId, vehicleId]);
  const roster = useRoster(fleet.id);
  const [d, setD] = useState(driverId ?? "");
  const [v, setV] = useState(vehicleId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nowMs] = useState(() => Date.now());
  const manage = fleetCan(fleet.role, "manage");
  const m = fleet.market === "US" ? "US" : "NG";
  return (
    <>
      <PageHeader title="Assignments" description="Which driver drives which vehicle. History is kept for every trip." />
      {manage && (
        <Panel title="Assign a vehicle" className="mb-6">
          {!approved(fleet) ? <p className="text-sm text-muted">Available once Sanga has verified your fleet.</p> : (
            <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={async (e) => {
              e.preventDefault(); setBusy(true); setError(null);
              try { await fleets.assign(fleet.id, d, v); toast("Vehicle assigned"); list.reload(); roster.reload(); }
              catch (err) { const code = (err as { code?: string }).code ?? ""; setError(assignErrors[code] ?? (err as Error).message); } finally { setBusy(false); }
            }}>
              <Field label="Driver"><select required value={d} onChange={(e) => setD(e.target.value)} className={inputClass}><option value="">Choose a driver</option>{roster.drivers.filter((x) => x.status === "active").map((x) => <option key={x.driverId} value={x.driverId}>{x.name ?? x.phone}{x.vehicleId ? ` (has ${roster.plate(x.vehicleId)})` : ""}</option>)}</select></Field>
              <Field label="Vehicle"><select required value={v} onChange={(e) => setV(e.target.value)} className={inputClass}><option value="">Choose a vehicle</option>{roster.vehicles.filter((x) => x.status !== "retired").map((x) => <option key={x.id} value={x.id} disabled={x.eligible === false}>{x.plateNumber} · {x.make} {x.model}{x.eligible === false ? " (documents needed)" : ""}</option>)}</select></Field>
              <Button type="submit" busy={busy} disabled={!d || !v}>Assign</Button>
              {error && <div className="sm:col-span-3"><ErrorNote error={error} /></div>}
            </form>
          )}
        </Panel>
      )}
      <Panel title={driverId || vehicleId ? "Filtered history" : "History"}>
        {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
          <Table head={["Driver", "Vehicle", "From", "Until", ""]} empty={<Empty title="No assignments yet" />}>
            {(list.data ?? []).map((a) => (
              <tr key={a.id}>
                <td className="px-5 py-3 font-semibold">{roster.driverName(a.driverId)}</td>
                <td className="px-5 py-3">{roster.plate(a.vehicleId)}</td>
                <td className="px-5 py-3 text-muted">{dateTime(a.startsAt, m)}</td>
                <td className="px-5 py-3 text-muted">{a.status === "active" && (!a.endsAt || new Date(a.endsAt).getTime() > nowMs) ? <Badge tone="green">Current</Badge> : dateTime(a.endsAt, m)}</td>
                <td className="px-5 py-3 text-right">{manage && a.status === "active" && <Button small variant="secondary" onClick={async () => { try { await fleets.endAssignment(fleet.id, a.id); toast("Assignment ended"); list.reload(); roster.reload(); } catch (e) { toast((e as Error).message); } }}>End</Button>}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}

// ——— Trips ———

const timelineText: Record<string, string> = { requested: "Requested", accepted: "Driver accepted", driver_arrived: "Driver arrived", started: "Trip started", completed: "Completed", cancelled: "Cancelled" };

export function Trips() {
  const fleet = useFleet();
  const { market } = useFleetPortal();
  const id = useSearchParams().get("id");
  const [status, setStatus] = useState("");
  const list = useLoad(() => fleets.trips(fleet.id, { status: status || undefined }), [fleet.id, status]);
  const trip = useLoad(() => (id ? fleets.trip(fleet.id, id) : Promise.resolve(null)), [fleet.id, id]);
  const roster = useRoster(fleet.id);
  if (id) {
    return (
      <>
        <PageHeader title={trip.data?.reference ?? "Trip"} back={{ label: "Trips", href: fleetHref("trips") }} />
        {trip.loading ? <Loading /> : trip.error || !trip.data ? <ErrorNote error={trip.error ?? "Trip not found"} /> : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Trip">
              <dl className="grid grid-cols-[7rem_1fr] gap-y-3 text-sm">
                <dt className="text-muted">Status</dt><dd><Badge>{label(trip.data.status)}</Badge></dd>
                <dt className="text-muted">Type</dt><dd>{label(trip.data.kind ?? "ride")}</dd>
                <dt className="text-muted">Driver</dt><dd>{roster.driverName(trip.data.driverId)}</dd>
                <dt className="text-muted">From</dt><dd>{trip.data.pickup?.address ?? "—"}</dd>
                <dt className="text-muted">To</dt><dd>{trip.data.dropoff?.address ?? "—"}</dd>
                <dt className="text-muted">Fare</dt><dd>{money(trip.data.fare ?? null, market)}</dd>
              </dl>
              {trip.data.earnings && (
                <dl className="mt-5 grid grid-cols-[10rem_1fr] gap-y-2 border-t border-slate-100 pt-4 text-sm">
                  <dt className="text-muted">Sanga commission</dt><dd>{money(trip.data.earnings.sangaCommission, market)}</dd>
                  {fleet.settlementMode === "fleet_managed" ? <><dt className="text-muted">To your fleet</dt><dd>{money(trip.data.earnings.postCommission, market)}</dd></> : <><dt className="text-muted">Driver</dt><dd>{money(trip.data.earnings.driverAmount ?? null, market)}</dd><dt className="text-muted">Your fleet</dt><dd>{money(trip.data.earnings.fleetAmount ?? null, market)}</dd></>}
                </dl>
              )}
            </Panel>
            <Panel title="Timeline">
              <ol className="space-y-2 text-sm">{(trip.data.timeline ?? []).map((t) => <li key={t.key} className="flex justify-between gap-3"><span>{timelineText[t.key] ?? label(t.key)}</span><span className="text-muted">{dateTime(t.at, market)}</span></li>)}</ol>
            </Panel>
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <PageHeader title="Trips" description="Trips and deliveries by your drivers." />
      <Panel>
        <div className="mb-4 max-w-xs"><Field label="Status"><select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}><option value="">All</option><option value="completed">Completed</option><option value="in_progress">In progress</option><option value="cancelled">Cancelled</option></select></Field></div>
        {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
          <Table head={["Trip", "Driver", "Fare", "Status", "Date"]} empty={<Empty title="No trips yet" />}>
            {(list.data ?? []).map((t) => (
              <tr key={t.id} className="hover:bg-surface">
                <td className="px-5 py-3 font-semibold"><a className="text-brand-700 hover:underline" href={fleetHref("trips", { id: t.id })}>{t.reference ?? t.id.slice(0, 8)}</a>{t.kind === "delivery" && <span className="ml-2 text-xs font-normal text-muted">Delivery</span>}</td>
                <td className="px-5 py-3">{roster.driverName(t.driverId)}</td>
                <td className="px-5 py-3">{money(t.fare ?? null, market)}</td>
                <td className="px-5 py-3"><Badge>{label(t.status)}</Badge></td>
                <td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(t.completedAt ?? t.createdAt, market)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}

// ——— Earnings ———

export function Earnings() {
  const fleet = useFleet();
  const { market } = useFleetPortal();
  const [from, setFrom] = useState(() => new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const e = useLoad(() => fleets.earnings(fleet.id, { from: `${from}T00:00:00.000Z`, to: `${to}T23:59:59.999Z` }), [fleet.id, from, to]);
  const roster = useRoster(fleet.id);
  if (!fleetCan(fleet.role, "money")) return <Empty title="Only owners and finance can see earnings" />;
  const t = e.data?.totals;
  const managed = fleet.settlementMode !== "fleet_managed";
  return (
    <>
      <PageHeader title="Earnings" description={managed ? "Per trip: the fare, Sanga's commission (taken first), then the driver and fleet shares." : "Per trip: the fare, Sanga's commission, and the proceeds paid to your fleet."}
        actions={<Button variant="secondary" href={reportHref(fleet.id, "earnings", from, to)}><Download className="h-4 w-4" />CSV</Button>} />
      <div className="mb-4 flex flex-wrap gap-3"><Field label="From"><input type="date" value={from} onChange={(x) => setFrom(x.target.value)} className={inputClass} /></Field><Field label="To"><input type="date" value={to} onChange={(x) => setTo(x.target.value)} className={inputClass} /></Field></div>
      {e.loading ? <Loading /> : e.error ? <ErrorNote error={e.error} onRetry={e.reload} /> : t && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat label="Trips" value={t.trips} />
            <Stat label="Fares" value={money(t.fare, market)} />
            <Stat label="Sanga commission" value={money(t.sangaCommission, market)} />
            {managed ? <><Stat label="Drivers" value={money(t.driverAmount, market)} /><Stat label="Your fleet" value={money(t.fleetAmount, market)} /></> : <Stat label="Paid to your fleet" value={money(t.postCommission, market)} />}
          </div>
          <Panel className="mt-6">
            <Table head={managed ? ["Trip", "Driver", "Fare", "Commission", "Driver", "Fleet", "State"] : ["Trip", "Driver", "Fare", "Commission", "To your fleet", "State"]} empty={<Empty title="No earnings in this period" />}>
              {(e.data?.items ?? []).map((r, i) => (
                <tr key={r.rideId ?? i}>
                  <td className="px-5 py-3">{r.reference ?? r.rideId?.slice(0, 8)}<span className="block text-xs text-muted">{dateTime(r.completedAt, market)}</span></td>
                  <td className="px-5 py-3">{roster.driverName(r.driverId)}</td>
                  <td className="px-5 py-3">{money(r.fare, market)}</td>
                  <td className="px-5 py-3">{money(r.sangaCommission, market)}</td>
                  {managed ? <><td className="px-5 py-3">{money(r.driverAmount ?? null, market)}</td><td className="px-5 py-3">{money(r.fleetAmount ?? null, market)}</td></> : <td className="px-5 py-3">{money(r.postCommission, market)}</td>}
                  <td className="px-5 py-3"><Badge>{label(r.settlementState ?? "pending")}</Badge></td>
                </tr>
              ))}
            </Table>
          </Panel>
        </>
      )}
      <div className="mt-6"><ComingSoon title="Payouts to your fleet" text="Paying fleet earnings out to your bank account is waiting on a decision about the fleet payout rail." /></div>
    </>
  );
}

// ——— Settlement ———

export function Settlement() {
  const fleet = useFleet();
  const toast = useToast();
  const s = useLoad(() => fleets.settlement(fleet.id), [fleet.id]);
  const [mode, setMode] = useState("");
  const [driverPct, setDriverPct] = useState("");
  const [from, setFrom] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [tomorrow] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  if (!fleetCan(fleet.role, "money")) return <Empty title="Only owners and finance can see settlement" />;
  if (s.loading) return <Loading />;
  if (s.error || !s.data) return <ErrorNote error={s.error ?? "Couldn't load settlement"} onRetry={s.reload} />;
  const cur = s.data;
  const example = 10_000;
  const commission = (example * cur.commissionRate) / 100;
  const rest = example - commission;
  return (
    <>
      <PageHeader title="Settlement" description="How each fare is shared. Changes apply from a future date and never change past trips." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Current">
          <dl className="grid grid-cols-[10rem_1fr] gap-y-3 text-sm">
            <dt className="text-muted">Mode</dt><dd className="font-semibold">{cur.mode === "fleet_managed" ? "Fleet-managed" : "Sanga-managed"}</dd>
            <dt className="text-muted">Sanga commission</dt><dd>{cur.commissionRate}% (taken first)</dd>
            {cur.mode === "sanga_managed" && <><dt className="text-muted">Default split</dt><dd>Driver {cur.defaultSplit.driverPercent}% · Fleet {cur.defaultSplit.fleetPercent}% of what&apos;s left</dd></>}
            <dt className="text-muted">Since</dt><dd>{cur.effectiveFrom ? dateTime(cur.effectiveFrom, "NG") : "Fleet created"}</dd>
          </dl>
          <div className="mt-5 rounded-xl bg-surface p-4 text-sm">
            <p className="font-semibold">On a ₦10,000 fare</p>
            <p className="mt-1 text-muted">Sanga {money(commission, "NG")} → {cur.mode === "sanga_managed" ? `driver ${money((rest * cur.defaultSplit.driverPercent) / 100, "NG")} · fleet ${money((rest * cur.defaultSplit.fleetPercent) / 100, "NG")}` : `your fleet ${money(rest, "NG")} (you pay the driver)`}</p>
          </div>
          {cur.pendingChange && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">Scheduled from {dateTime(cur.pendingChange.effectiveFrom, "NG")}: {cur.pendingChange.mode ? (cur.pendingChange.mode === "fleet_managed" ? "fleet-managed" : "Sanga-managed") : ""}{cur.pendingChange.defaultSplit ? ` driver ${cur.pendingChange.defaultSplit.driverPercent}% / fleet ${cur.pendingChange.defaultSplit.fleetPercent}%` : ""}</p>}
        </Panel>
        {fleet.role === "owner" && (
          <Panel title="Schedule a change">
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault(); setBusy(true);
              const dp = driverPct ? Number(driverPct) : null;
              try {
                await fleets.changeSettlement(fleet.id, { ...(mode ? { mode } : {}), ...(dp !== null ? { defaultSplit: { driverPercent: dp, fleetPercent: Math.round((100 - dp) * 100) / 100 } } : {}), effectiveFrom: `${from}T00:00:00.000Z` });
                toast("Change scheduled. Sanga operations are notified."); setMode(""); setDriverPct(""); s.reload();
              } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
            }}>
              <Field label="Mode"><select value={mode} onChange={(e) => setMode(e.target.value)} className={inputClass}><option value="">Keep current mode</option><option value="sanga_managed">Sanga-managed: Sanga pays drivers their share</option><option value="fleet_managed">Fleet-managed: Sanga pays your fleet; you pay drivers</option></select></Field>
              <div className="flex flex-wrap gap-3">
                <Field label="Default driver share (%)" hint="Of what's left after commission."><input inputMode="decimal" value={driverPct} onChange={(e) => setDriverPct(e.target.value.replace(/[^\d.]/g, ""))} className={`${inputClass} w-32`} /></Field>
                <Field label="Fleet share (%)"><input disabled value={driverPct ? Math.round((100 - Number(driverPct)) * 100) / 100 : ""} className={`${inputClass} w-32`} /></Field>
              </div>
              <Field label="From"><input type="date" value={from} min={tomorrow} onChange={(e) => setFrom(e.target.value)} className={inputClass} /></Field>
              <Button type="submit" busy={busy} disabled={!mode && !driverPct}>Schedule change</Button>
            </form>
          </Panel>
        )}
      </div>
    </>
  );
}

// ——— Issues ———

const issueSteps = ["reported", "triaged", "in_progress", "resolution_submitted", "resolved"] as const;
const issueStepText: Record<string, string> = { reported: "Reported", triaged: "Triaged", in_progress: "In progress", resolution_submitted: "Fix submitted", resolved: "Resolved", reopen: "Reopened" };

export function Issues() {
  const fleet = useFleet();
  const toast = useToast();
  const m = fleet.market === "US" ? "US" : "NG";
  const list = useLoad(() => fleets.issues(fleet.id), [fleet.id]);
  const roster = useRoster(fleet.id);
  const [open, setOpen] = useState(false);
  const blank = { kind: "incident" as IssueKind, title: "", description: "", vehicleId: "", driverId: "" };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const manage = fleetCan(fleet.role, "manage");
  const move = async (issueId: string, status: "triaged" | "in_progress" | "resolution_submitted" | "resolved" | "reopen") => {
    try { await fleets.issueStatus(fleet.id, issueId, status); toast(status === "reopen" ? "Issue reopened" : `Marked ${issueStepText[status].toLowerCase()}`); list.reload(); } catch (e) { toast((e as Error).message); }
  };
  return (
    <>
      <PageHeader title="Issues" description="Incidents and maintenance, from reported to resolved." actions={manage ? <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Report an issue</Button> : undefined} />
      <Panel>
        {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
          <Table head={["Issue", "About", "Status", "Opened", ""]} empty={<Empty title="No issues" />}>
            {(list.data ?? []).map((i) => {
              const next = issueSteps[issueSteps.indexOf(i.status as (typeof issueSteps)[number]) + 1];
              const last = i.history?.[i.history.length - 1];
              return (
                <tr key={i.id}>
                  <td className="px-5 py-3 font-semibold">{i.title}<span className="block text-xs font-normal text-muted">{label(i.kind ?? "incident")}{i.description ? ` · ${i.description}` : ""}</span></td>
                  <td className="px-5 py-3 text-sm">{[i.vehicleId ? roster.plate(i.vehicleId) : null, i.driverId ? roster.driverName(i.driverId) : null].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="px-5 py-3"><Badge>{issueStepText[i.status] ?? label(i.status)}</Badge>{last?.note && <span className="mt-1 block text-xs text-muted">{last.note}</span>}</td>
                  <td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(i.createdAt, m)}</td>
                  <td className="px-5 py-3 text-right">{manage && (next ? <Button small variant="secondary" onClick={() => void move(i.id, next as "triaged")}>Mark {issueStepText[next].toLowerCase()}</Button> : <Button small variant="ghost" onClick={() => void move(i.id, "reopen")}>Reopen</Button>)}</td>
                </tr>
              );
            })}
          </Table>
        )}
      </Panel>
      <Dialog open={open} onClose={() => setOpen(false)} title="Report an issue">
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true);
          try { await fleets.reportIssue(fleet.id, { kind: f.kind, title: f.title.trim(), description: f.description.trim() || undefined, vehicleId: f.vehicleId || undefined, driverId: f.driverId || undefined }); toast("Issue reported"); setF(blank); setOpen(false); list.reload(); }
          catch (err) { toast((err as Error).message); } finally { setBusy(false); }
        }}>
          <Field label="Type"><select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as IssueKind })} className={inputClass}><option value="incident">Incident (accident, damage, safety)</option><option value="maintenance">Maintenance (repair, service)</option></select></Field>
          <Field label="What happened?"><input required minLength={3} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={inputClass} /></Field>
          <Field label="Details (optional)"><input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={inputClass} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Vehicle (optional)"><select value={f.vehicleId} onChange={(e) => setF({ ...f, vehicleId: e.target.value })} className={inputClass}><option value="">None</option>{roster.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber}</option>)}</select></Field>
            <Field label="Driver (optional)"><select value={f.driverId} onChange={(e) => setF({ ...f, driverId: e.target.value })} className={inputClass}><option value="">None</option>{roster.drivers.map((d) => <option key={d.driverId} value={d.driverId}>{d.name ?? d.phone}</option>)}</select></Field>
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" busy={busy} disabled={f.title.trim().length < 3}>Report</Button></div>
        </form>
      </Dialog>
    </>
  );
}

// ——— Team ———

const roleText: Record<FleetRole, string> = { owner: "Owner: everything, including money and team", operations: "Operations: drivers, vehicles, assignments, issues", finance: "Finance: earnings, settlement, reports", viewer: "Viewer: read-only" };

export function Team() {
  const fleet = useFleet();
  const { market, me } = useFleetPortal();
  const toast = useToast();
  const list = useLoad(() => fleets.team(fleet.id), [fleet.id]);
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<FleetRole>("operations");
  const [busy, setBusy] = useState(false);
  const owner = fleet.role === "owner";
  return (
    <>
      <PageHeader title="Team" description="People who manage the fleet with you. Every fleet keeps at least one owner." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <Panel>
          {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
            <Table head={["Name", "Role", "Status", ""]}>
              {(list.data ?? []).map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3 font-semibold">{m.name ?? m.phone}<span className="block text-xs font-normal text-muted">{m.phone}</span></td>
                  <td className="px-5 py-3">{owner && m.phone !== me?.phone ? (
                    <select aria-label={`Role for ${m.name ?? m.phone}`} value={m.role} onChange={async (e) => { try { await fleets.updateTeam(fleet.id, m.id, e.target.value as FleetRole); list.reload(); } catch (err) { toast((err as Error).message); } }} className="h-9 rounded-lg border border-slate-200 px-2 text-sm">{(Object.keys(roleText) as FleetRole[]).map((r) => <option key={r} value={r}>{label(r)}</option>)}</select>
                  ) : label(m.role)}</td>
                  <td className="px-5 py-3"><Badge>{label(m.status)}</Badge></td>
                  <td className="px-5 py-3 text-right">{owner && m.phone !== me?.phone && <Button small variant="danger" onClick={async () => { if (!window.confirm(`Remove ${m.name ?? m.phone}?`)) return; try { await fleets.removeTeam(fleet.id, m.id); list.reload(); } catch (e) { toast((e as Error).message); } }}>Remove</Button>}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
        {owner && (
          <Panel title="Invite a team member">
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault(); setBusy(true);
              try { await fleets.inviteTeam(fleet.id, normalisePhone(phone, market), role); toast("Invitation sent"); setPhone(""); list.reload(); }
              catch (err) { toast((err as Error).message); } finally { setBusy(false); }
            }}>
              <Field label="Phone"><input required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} /></Field>
              <Field label="Role"><select value={role} onChange={(e) => setRole(e.target.value as FleetRole)} className={inputClass}>{(Object.keys(roleText) as FleetRole[]).map((r) => <option key={r} value={r}>{roleText[r]}</option>)}</select></Field>
              <Button type="submit" busy={busy}>Send invitation</Button>
            </form>
          </Panel>
        )}
      </div>
    </>
  );
}

// ——— Reports ———

export function Reports() {
  const fleet = useFleet();
  const [from, setFrom] = useState(() => new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  if (!fleetCan(fleet.role, "money")) return <Empty title="Only owners and finance can download reports" />;
  return (
    <>
      <PageHeader title="Reports" description="CSV files for your accounts." />
      <div className="mb-6 flex flex-wrap gap-3"><Field label="From"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} /></Field><Field label="To"><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} /></Field></div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {([["earnings", "Earnings", "Per trip: fare, commission and shares."], ["trips", "Trips", "Every trip and delivery by your drivers."], ["drivers", "Drivers", "Drivers, status, vehicle and split."]] as const).map(([type, title, text]) => (
          <Panel key={type} title={title}><p className="text-sm text-muted">{text}</p><div className="mt-4"><Button variant="secondary" href={reportHref(fleet.id, type, from, to)}><Download className="h-4 w-4" />Download CSV</Button></div></Panel>
        ))}
      </div>
    </>
  );
}

// ——— Settings (fleet details, verification, join code, audit) ———

const auditText: Record<string, string> = {
  "fleet.created": "Applied as a fleet partner", "fleet.updated": "Changed fleet details", "fleet.approved": "Sanga approved the fleet", "fleet.rejected": "Sanga declined the fleet", "fleet.more_info": "Sanga asked for more information", "fleet.reviewed": "Sanga reviewed the fleet",
  "team.invited": "Invited a team member", "team.updated": "Changed a team role", "team.removed": "Removed a team member",
  "invite.sent": "Invited a driver", "invite.revoked": "Revoked a driver invitation", "invite.accepted": "A driver joined", "driver.joined": "A driver joined", "driver.suspended": "Suspended a driver", "driver.resumed": "Resumed a driver", "driver.ended": "Ended a driver relationship", "driver.suspend": "Suspended a driver", "driver.resume": "Resumed a driver", "driver.end": "Ended a driver relationship",
  "vehicle.created": "Added a vehicle", "vehicle.updated": "Changed a vehicle", "vehicle.retired": "Retired a vehicle", "vehicle.reactivated": "Reactivated a vehicle", "vehicle.document_added": "Added a vehicle document",
  "assignment.created": "Assigned a vehicle", "assignment.ended": "Ended an assignment", "settlement.change_scheduled": "Scheduled a settlement change", "split.override_set": "Set a driver split", "split.override_removed": "Removed a driver split",
  "issue.created": "Reported an issue", "issue.status": "Moved an issue",
};

function auditLine(a: { action: string; detail?: Record<string, unknown> | null }) {
  const d = a.detail ?? {};
  const base = auditText[a.action] ?? label(a.action.replace(/\./g, " "));
  if (a.action === "issue.status" && typeof d.status === "string") return `Moved an issue to ${(issueStepText[d.status] ?? label(d.status)).toLowerCase()}`;
  if (a.action === "split.override_set" && d.driverPercent !== undefined) return `${base} (${d.driverPercent}% driver / ${d.fleetPercent}% fleet)`;
  if (a.action === "vehicle.document_added" && typeof d.type === "string") return `${base} (${label(d.type).toLowerCase()})`;
  if ((a.action === "fleet.approved" || a.action === "fleet.rejected" || a.action === "fleet.more_info") && typeof d.note === "string" && d.note) return `${base}: ${d.note}`;
  if (a.action.startsWith("driver.") && typeof d.reason === "string" && d.reason) return `${base}: ${d.reason}`;
  if (a.action === "fleet.updated" && Array.isArray(d.fields)) return `${base} (${(d.fields as string[]).map((f) => label(f.replace(/([A-Z])/g, " $1")).toLowerCase()).join(", ")})`;
  return base;
}

export function Settings({ view }: { view: "details" | "audit" }) {
  const fleet = useFleet();
  const { refresh } = useFleetPortal();
  const toast = useToast();
  const [f, setF] = useState({ name: fleet.name, legalName: fleet.legalName, registrationNumber: fleet.registrationNumber, address: fleet.address, email: fleet.email ?? "", description: fleet.description ?? "" });
  const [busy, setBusy] = useState(false);
  const audit = useLoad(() => (view === "audit" ? fleets.audit(fleet.id) : Promise.resolve([])), [fleet.id, view]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const owner = fleet.role === "owner";
  return (
    <>
      <PageHeader title="Settings" />
      <nav aria-label="Settings" className="mb-6 flex gap-2">
        {([["settings", "Fleet"], ["settings/audit", "Audit log"]] as const).map(([p, t]) => <a key={p} href={fleetHref(p)} aria-current={(view === "details" ? "settings" : "settings/audit") === p ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${(view === "details" ? "settings" : "settings/audit") === p ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200"}`}>{t}</a>)}
      </nav>
      {view === "details" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
          <Panel title="Fleet details">
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
              e.preventDefault(); setBusy(true);
              try { await fleets.update(fleet.id, { name: f.name.trim(), legalName: f.legalName.trim(), registrationNumber: f.registrationNumber.trim(), address: f.address.trim(), email: f.email.trim() || undefined, description: f.description.trim() || undefined }); toast("Saved. Changing legal details sends your fleet back for review."); await refresh(); }
              catch (err) { toast((err as Error).message); } finally { setBusy(false); }
            }}>
              <Field label="Fleet name"><input disabled={!owner} required value={f.name} onChange={set("name")} className={inputClass} /></Field>
              <Field label="Registered company name"><input disabled={!owner} required value={f.legalName} onChange={set("legalName")} className={inputClass} /></Field>
              <Field label="Registration number"><input disabled={!owner} required value={f.registrationNumber} onChange={set("registrationNumber")} className={inputClass} /></Field>
              <Field label="Address"><input disabled={!owner} required value={f.address} onChange={set("address")} className={inputClass} /></Field>
              <Field label="Email"><input disabled={!owner} type="email" value={f.email} onChange={set("email")} className={inputClass} /></Field>
              <Field label="About"><input disabled={!owner} value={f.description} onChange={set("description")} className={inputClass} /></Field>
              {owner && <div className="sm:col-span-2"><Button type="submit" busy={busy}>Save</Button></div>}
            </form>
          </Panel>
          <div className="space-y-6">
            <Panel title="Verification">
              <Badge tone={fleet.verificationStatus === "approved" ? "green" : fleet.verificationStatus === "rejected" ? "red" : "amber"}>{label(fleet.verificationStatus)}</Badge>
              {fleet.verificationNote && <p className="mt-3 rounded-xl bg-surface p-3 text-sm">{fleet.verificationNote}</p>}
              <p className="mt-3 text-xs text-muted">Sanga reviews every fleet. You&apos;ll see the result here.</p>
            </Panel>
            {fleet.joinCode && <Panel title="Join code"><p className="text-2xl font-extrabold tracking-widest">{fleet.joinCode}</p><p className="mt-2 text-xs text-muted">Drivers can also join by entering this code in the driver app.</p></Panel>}
          </div>
        </div>
      ) : (
        <Panel title="Audit log">
          {audit.loading ? <Loading /> : audit.error ? <ErrorNote error={audit.error} onRetry={audit.reload} /> : (
            <Table head={["When", "What"]} empty={<Empty title="Nothing recorded yet" />}>
              {(audit.data ?? []).map((a) => (
                <tr key={a.id}><td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(a.createdAt, "NG")}</td>
                  <td className="px-5 py-3">{auditLine(a)}</td></tr>
              ))}
            </Table>
          )}
        </Panel>
      )}
    </>
  );
}

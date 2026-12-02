"use client";

import { Plus, UserPlus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { normalisePhone } from "@/components/app-ui/SignInForm";
import { Badge, Button, Dialog, Empty, ErrorNote, Field, Loading, PageHeader, Panel, Table, inputClass, useLoad, useToast } from "@/components/app-ui/ui";
import { date, dateTime, label } from "@/lib/business-portal/format";
import { approved, fleetCan, fleets, type AssistStatus, type DriverStatus, type FleetDriver, type Vehicle, type VehicleDocument, type VehicleType } from "@/lib/fleet-live/api";
import { fleetHref } from "@/lib/fleet-live/routes";
import { useFleet, useFleetPortal } from "../FleetProvider";
import { useRoster } from "../useRoster";

const driverName = (d: { name?: string | null; phone?: string | null }) => d.name ?? d.phone ?? "Driver";
const notApproved = "Available once Sanga has verified your fleet.";
const statusText: Record<DriverStatus, string> = { active: "Active", suspended: "Suspended", removed: "Ended by the fleet", left: "Left the fleet" };
const statusTone = (s?: string) => (s === "active" ? "green" : s === "suspended" ? "amber" : "gray") as "green" | "amber" | "gray";
const docTone = (s?: string) => (s === "ok" ? "green" : s === "expiring" ? "amber" : s === "expired" || s === "missing" ? "red" : "gray") as "green" | "amber" | "red" | "gray";
const docText: Record<string, string> = { ok: "Valid", expiring: "Expiring soon", expired: "Expired", missing: "Missing" };
const vehicleTypes: { value: VehicleType; label: string }[] = [{ value: "car", label: "Car" }, { value: "suv", label: "SUV" }, { value: "minivan", label: "Minivan" }, { value: "motorcycle", label: "Motorcycle" }];

// ——— Drivers ———

export function Drivers() {
  const fleet = useFleet();
  const id = useSearchParams().get("id");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const list = useLoad(() => fleets.drivers(fleet.id, { q: q.trim() || undefined, status: status || undefined }), [fleet.id, q, status]);
  const invites = useLoad(() => fleets.invites(fleet.id, "pending"), [fleet.id]);
  const roster = useRoster(fleet.id);
  const [inviteOpen, setInviteOpen] = useState(false);
  const manage = fleetCan(fleet.role, "manage");
  if (id) return <DriverDetail driverId={id} />;
  return (
    <>
      <PageHeader title="Drivers" description="Drivers join your fleet by accepting your invitation in the Sanga Ride – Drive & Deliver app. A driver can be in one fleet at a time."
        actions={manage ? <Button onClick={() => setInviteOpen(true)} disabled={!approved(fleet)}><UserPlus className="h-4 w-4" />Invite driver</Button> : undefined} />
      {manage && !approved(fleet) && <p className="mb-4 text-sm text-muted">{notApproved}</p>}
      <Panel>
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_200px]">
          <Field label="Search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or phone" className={inputClass} /></Field>
          <Field label="Status"><select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}><option value="">All</option>{(Object.keys(statusText) as DriverStatus[]).map((s) => <option key={s} value={s}>{statusText[s]}</option>)}</select></Field>
        </div>
        {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
          <Table head={["Driver", "Status", "Vehicle", "Rating", "Joined", ""]} empty={<Empty title="No drivers yet" text={approved(fleet) ? "Invite a driver by phone. They accept in the driver app." : notApproved} />}>
            {(list.data ?? []).map((d: FleetDriver) => (
              <tr key={d.driverId} className="hover:bg-surface">
                <td className="px-5 py-3 font-semibold">{driverName(d)}<span className="block text-xs font-normal text-muted">{d.phone}</span></td>
                <td className="px-5 py-3"><Badge tone={statusTone(d.status)}>{statusText[d.status ?? "active"] ?? label(d.status)}</Badge>{d.online && (d.status === "active" || d.status === "suspended") ? <span className="ml-2 text-xs font-semibold text-emerald-700">Online</span> : null}</td>
                <td className="px-5 py-3">{d.vehicleId ? roster.plate(d.vehicleId) : "—"}</td>
                <td className="px-5 py-3">{d.rating ? d.rating.toFixed(1) : "—"}</td>
                <td className="px-5 py-3 text-muted">{date(d.joinedAt, fleet.market === "US" ? "US" : "NG")}</td>
                <td className="px-5 py-3 text-right"><Button small variant="secondary" href={fleetHref("drivers", { id: d.driverId })}>Open</Button></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      <Panel title={`Pending invitations (${(invites.data ?? []).length})`} className="mt-6">
        {(invites.data ?? []).length === 0 ? <p className="text-sm text-muted">No pending invitations.</p> : (
          <Table head={["Phone", "Sent", ""]}>
            {(invites.data ?? []).map((i) => (
              <tr key={i.id}><td className="px-5 py-3">{i.phone}</td><td className="px-5 py-3 text-muted">{dateTime(i.createdAt, fleet.market === "US" ? "US" : "NG")}</td>
                <td className="px-5 py-3 text-right">{manage && <RevokeButton inviteId={i.id} onDone={invites.reload} />}</td></tr>
            ))}
          </Table>
        )}
      </Panel>
      <InviteDriver open={inviteOpen} onClose={() => setInviteOpen(false)} onDone={invites.reload} />
    </>
  );
}

function RevokeButton({ inviteId, onDone }: { inviteId: string; onDone: () => void }) {
  const fleet = useFleet();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return <Button small variant="danger" busy={busy} onClick={async () => { setBusy(true); try { await fleets.revokeInvite(fleet.id, inviteId); toast("Invitation revoked"); onDone(); } catch (e) { toast((e as Error).message); } finally { setBusy(false); } }}>Revoke</Button>;
}

function InviteDriver({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const fleet = useFleet();
  const { market } = useFleetPortal();
  const toast = useToast();
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open={open} onClose={onClose} title="Invite a driver">
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError(null);
        try { await fleets.inviteDriver(fleet.id, normalisePhone(phone, market)); toast("Invitation sent. They accept it in the driver app."); setPhone(""); onDone(); onClose(); }
        catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}>
        <p className="text-sm text-muted">The driver gets the invitation in the Sanga Ride – Drive &amp; Deliver app. If they don&apos;t have an account yet, it waits until they sign up and are approved.</p>
        <Field label="Driver's phone"><input required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} /></Field>
        {error && <ErrorNote error={error} />}
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" busy={busy}>Send invitation</Button></div>
      </form>
    </Dialog>
  );
}

function DriverDetail({ driverId }: { driverId: string }) {
  const fleet = useFleet();
  const toast = useToast();
  const d = useLoad(() => fleets.driver(fleet.id, driverId), [fleet.id, driverId]);
  const settlement = useLoad(() => fleets.settlement(fleet.id).catch(() => null), [fleet.id]);
  const [driverPct, setDriverPct] = useState("");
  const [from, setFrom] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState<string | null>(null);
  const [action, setAction] = useState<"suspend" | "resume" | "end" | null>(null);
  const [reason, setReason] = useState("");
  const manage = fleetCan(fleet.role, "manage");
  const owner = fleet.role === "owner";
  const m = fleet.market === "US" ? "US" : "NG";
  if (d.loading) return <Loading />;
  if (d.error || !d.data) return <ErrorNote error={d.error ?? "Driver not found"} onRetry={d.reload} />;
  const driver = d.data;
  const status = driver.status ?? "active";
  const current = status === "active" || status === "suspended";
  const split = driver.split;
  const act = async (a: "suspend" | "resume" | "end", why: string) => {
    setBusy(a);
    try { await fleets.driverAction(fleet.id, driverId, a, why); toast(a === "suspend" ? "Driver suspended in your fleet" : a === "resume" ? "Driver resumed" : "Relationship ended"); setAction(null); setReason(""); d.reload(); }
    catch (e) { toast((e as Error).message); } finally { setBusy(null); }
  };
  const actionText = { suspend: { title: "Suspend this driver", hint: "They won't get new fleet jobs until you resume them.", button: "Suspend" }, resume: { title: "Resume this driver", hint: "They can take fleet jobs again.", button: "Resume" }, end: { title: "End the relationship", hint: `${driverName(driver)} leaves ${fleet.name}. Their past trips and earnings are kept.`, button: "End relationship" } } as const;
  const v = driver.assignedVehicle;
  return (
    <>
      <PageHeader title={driverName(driver)} description={driver.phone ?? undefined} back={{ label: "Drivers", href: fleetHref("drivers") }} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Relationship">
          <dl className="grid grid-cols-[9rem_1fr] gap-y-3 text-sm">
            <dt className="text-muted">Status</dt><dd><Badge tone={statusTone(status)}>{statusText[status as DriverStatus] ?? label(status)}</Badge>{driver.online && current ? <span className="ml-2 text-xs font-semibold text-emerald-700">Online now</span> : null}</dd>
            <dt className="text-muted">Joined</dt><dd>{dateTime(driver.relationship?.joinedAt ?? driver.joinedAt, m)}</dd>
            {driver.relationship?.leftAt && <><dt className="text-muted">Left</dt><dd>{dateTime(driver.relationship.leftAt, m)}{driver.relationship.reason ? ` · ${driver.relationship.reason}` : ""}</dd></>}
            <dt className="text-muted">Vehicle</dt><dd>{v ? `${v.plateNumber ?? ""} · ${[v.colour, v.make, v.model].filter(Boolean).join(" ")}` : "Not assigned"}</dd>
            <dt className="text-muted">Rating</dt><dd>{driver.rating ? driver.rating.toFixed(1) : "—"}</dd>
            {driver.assist && <><dt className="text-muted">Sanga Assist</dt><dd><AssistLine a={driver.assist} m={m} /></dd></>}
            <dt className="text-muted">Can drive</dt><dd>{driver.eligibility?.eligible === false ? <>No{driver.eligibility.approvalStatus ? ` (Sanga approval: ${label(driver.eligibility.approvalStatus).toLowerCase()})` : ""}</> : "Yes"}</dd>
          </dl>
          {manage && current && (
            <div className="mt-5 flex flex-wrap gap-2">
              {status === "suspended" ? <Button small onClick={() => setAction("resume")}>Resume</Button> : <Button small variant="secondary" onClick={() => setAction("suspend")}>Suspend</Button>}
              <Button small variant="danger" onClick={() => setAction("end")}>End relationship</Button>
              <Button small variant="ghost" href={fleetHref("assignments", { driverId })}>Assignments</Button>
            </div>
          )}
          <p className="mt-3 text-xs text-muted">Suspending stops new fleet jobs; it never changes earnings already made.</p>
          <Dialog open={action !== null} onClose={() => { setAction(null); setReason(""); }} title={action ? actionText[action].title : ""}>
            {action && (
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (reason.trim().length >= 3) void act(action, reason.trim()); }}>
                <p className="text-sm text-muted">{actionText[action].hint}</p>
                <Field label="Reason" hint="Kept in your audit log."><input required minLength={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} /></Field>
                <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => { setAction(null); setReason(""); }}>Cancel</Button><Button type="submit" variant={action === "end" ? "danger" : "primary"} busy={busy === action} disabled={reason.trim().length < 3}>{actionText[action].button}</Button></div>
              </form>
            )}
          </Dialog>
        </Panel>
        <Panel title="Earnings split">
          {fleet.settlementMode === "fleet_managed" ? (
            <p className="text-sm text-muted">Your fleet is fleet-managed: Sanga pays you everything after its commission, and you pay this driver under your own agreement. The driver app shows them the fare, Sanga&apos;s commission and what goes to your fleet.</p>
          ) : (
            <>
              <p className="text-sm">{split ? <>This driver gets <strong>{split.driverPercent}%</strong> and your fleet <strong>{split.fleetPercent}%</strong> of each fare after Sanga&apos;s {settlement.data?.commissionRate ?? ""}% commission ({split.overrideActive ? "override for this driver" : "fleet default"}).</> : "Uses the fleet default split."}</p>
              {owner && current && (
                <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={async (e) => {
                  e.preventDefault(); const dp = Number(driverPct); if (!(dp >= 0 && dp <= 100)) return;
                  setBusy("split");
                  try { await fleets.setSplit(fleet.id, driverId, dp, Math.round((100 - dp) * 100) / 100, `${from}T00:00:00.000Z`); toast("Split saved. It applies from the date you chose."); setDriverPct(""); d.reload(); }
                  catch (err) { toast((err as Error).message); } finally { setBusy(null); }
                }}>
                  <Field label="Driver share (%)"><input inputMode="decimal" value={driverPct} onChange={(e) => setDriverPct(e.target.value.replace(/[^\d.]/g, ""))} className={`${inputClass} w-28`} /></Field>
                  <Field label="Fleet share (%)"><input disabled value={driverPct ? Math.round((100 - Number(driverPct)) * 100) / 100 : ""} className={`${inputClass} w-28`} /></Field>
                  <Field label="From"><input type="date" value={from} min={today} onChange={(e) => setFrom(e.target.value)} className={inputClass} /></Field>
                  <Button small type="submit" busy={busy === "split"} disabled={!driverPct}>Set override</Button>
                  {split?.overrideActive && <Button small variant="ghost" onClick={async () => { try { await fleets.clearSplit(fleet.id, driverId); toast("Back to the fleet default"); d.reload(); } catch (e) { toast((e as Error).message); } }}>Use fleet default</Button>}
                </form>
              )}
              <p className="mt-3 text-xs text-muted">Changes apply to future trips only; past trips keep the split they were earned under.</p>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}

// ——— Vehicles ———

export function Vehicles() {
  const fleet = useFleet();
  const id = useSearchParams().get("id");
  const list = useLoad(() => fleets.vehicles(fleet.id), [fleet.id]);
  const roster = useRoster(fleet.id);
  const [open, setOpen] = useState(false);
  const manage = fleetCan(fleet.role, "manage");
  if (id) return <VehicleDetail vehicleId={id} />;
  return (
    <>
      <PageHeader title="Vehicles" description="Every vehicle needs valid documents for your market before it can be assigned." actions={manage ? <Button onClick={() => setOpen(true)} disabled={!approved(fleet)}><Plus className="h-4 w-4" />Add vehicle</Button> : undefined} />
      {manage && !approved(fleet) && <p className="mb-4 text-sm text-muted">{notApproved}</p>}
      <Panel>
        {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
          <Table head={["Vehicle", "Plate", "Documents", "Driver", "Status", ""]} empty={<Empty title="No vehicles yet" text={approved(fleet) ? "Add your first vehicle." : notApproved} />}>
            {(list.data ?? []).map((v: Vehicle) => (
              <tr key={v.id} className="hover:bg-surface">
                <td className="px-5 py-3 font-semibold">{[v.colour, v.make, v.model].filter(Boolean).join(" ")}{v.year ? ` (${v.year})` : ""}<span className="block text-xs font-normal text-muted">{label(v.vehicleType ?? "car")}</span></td>
                <td className="px-5 py-3">{v.plateNumber}</td>
                <td className="px-5 py-3"><DocSummary v={v} /></td>
                <td className="px-5 py-3">{v.assignedDriverId ? roster.driverName(v.assignedDriverId) : "—"}</td>
                <td className="px-5 py-3"><Badge tone={v.status === "retired" ? "gray" : "green"}>{label(v.status ?? "active")}</Badge></td>
                <td className="px-5 py-3 text-right"><Button small variant="secondary" href={fleetHref("vehicles", { id: v.id })}>Open</Button></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      <AddVehicle open={open} onClose={() => setOpen(false)} onDone={() => { list.reload(); roster.reload(); }} />
    </>
  );
}

const assistText: Record<string, string> = { approved: "Approved", not_started: "Not approved", training: "In training", assessment: "Assessment", pending_review: "Under Sanga review", pending_inspection: "Waiting for inspection", suspended: "Suspended", revoked: "Revoked", expired: "Expired" };

/** Read-only: only Sanga Operations or Compliance can approve, suspend or revoke Assist (board #328). */
function AssistLine({ a, m }: { a: AssistStatus; m: "NG" | "US" }) {
  const tone = a.status === "approved" ? "green" : a.status === "suspended" || a.status === "revoked" || a.status === "expired" ? "red" : "gray";
  return (
    <span className="flex flex-col gap-1">
      <span><Badge tone={tone}>{assistText[a.status] ?? label(a.status)}</Badge>{a.status === "approved" && a.expiresAt ? <span className="ml-2 text-xs text-muted">until {date(a.expiresAt, m)}</span> : null}</span>
      <span className="text-xs text-muted">Approved by Sanga only. Drivers and vehicles are approved separately.</span>
    </span>
  );
}

function DocSummary({ v }: { v: Vehicle }) {
  const items = v.documents?.items ?? [];
  const worst = items.find((d) => d.required && (d.state === "expired" || d.state === "missing")) ?? items.find((d) => d.state === "expiring");
  if (v.documents?.status === "complete" && !worst) return <Badge tone="green">Complete</Badge>;
  return <Badge tone={docTone(worst?.state ?? "missing")}>{worst ? `${worst.label ?? label(worst.type)}: ${docText[worst.state ?? "missing"].toLowerCase()}` : "Incomplete"}</Badge>;
}

function AddVehicle({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const fleet = useFleet();
  const toast = useToast();
  const blank = { make: "", model: "", plateNumber: "", year: "", colour: "", vehicleType: "car" as VehicleType };
  const [v, setV] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: "make" | "model" | "plateNumber" | "colour") => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <Dialog open={open} onClose={onClose} title="Add a vehicle">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError(null);
        try { await fleets.addVehicle(fleet.id, { make: v.make.trim(), model: v.model.trim(), plateNumber: v.plateNumber.trim().toUpperCase(), year: v.year ? Number(v.year) : undefined, colour: v.colour.trim() || undefined, vehicleType: v.vehicleType }); toast("Vehicle added. Upload its documents next."); setV(blank); onDone(); onClose(); }
        catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}>
        <Field label="Make"><input required value={v.make} onChange={set("make")} placeholder="Toyota" className={inputClass} /></Field>
        <Field label="Model"><input required value={v.model} onChange={set("model")} placeholder="Corolla" className={inputClass} /></Field>
        <Field label="Plate number"><input required value={v.plateNumber} onChange={set("plateNumber")} className={inputClass} /></Field>
        <Field label="Type"><select value={v.vehicleType} onChange={(e) => setV({ ...v, vehicleType: e.target.value as VehicleType })} className={inputClass}>{vehicleTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></Field>
        <Field label="Year"><input inputMode="numeric" value={v.year} onChange={(e) => setV({ ...v, year: e.target.value.replace(/\D/g, "").slice(0, 4) })} className={inputClass} /></Field>
        <Field label="Colour"><input value={v.colour} onChange={set("colour")} className={inputClass} /></Field>
        {error && <div className="sm:col-span-2"><ErrorNote error={error} /></div>}
        <div className="flex justify-end gap-2 sm:col-span-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" busy={busy}>Add vehicle</Button></div>
      </form>
    </Dialog>
  );
}

async function upload(file: File) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const out = await res.json().catch(() => null);
  if (!res.ok || out?.success === false) throw new Error(out?.message ?? "Upload failed. Try again.");
  return (out?.data?.id ?? out?.data?.uploadId) as string;
}

function VehicleDetail({ vehicleId }: { vehicleId: string }) {
  const fleet = useFleet();
  const toast = useToast();
  const m = fleet.market === "US" ? "US" : "NG";
  const v = useLoad(() => fleets.vehicle(fleet.id, vehicleId), [fleet.id, vehicleId]);
  const types = useLoad(() => fleets.documentTypes(fleet.market).catch(() => null), [fleet.market]);
  const roster = useRoster(fleet.id);
  const [docType, setDocType] = useState("");
  const [expires, setExpires] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const manage = fleetCan(fleet.role, "manage");
  if (v.loading) return <Loading />;
  if (v.error || !v.data) return <ErrorNote error={v.error ?? "Vehicle not found"} onRetry={v.reload} />;
  const vehicle = v.data;
  const retired = vehicle.status === "retired";
  const docs: VehicleDocument[] = vehicle.documents?.items ?? [];
  const chosenType = types.data?.types.find((t) => t.type === docType);
  const needsExpiry = chosenType?.expires ?? true;
  return (
    <>
      <PageHeader title={`${vehicle.make} ${vehicle.model}`} description={vehicle.plateNumber} back={{ label: "Vehicles", href: fleetHref("vehicles") }}
        actions={manage ? <Button variant={retired ? "primary" : "danger"} onClick={async () => { if (!retired && !window.confirm("Retire this vehicle? It can't be assigned until you reactivate it.")) return; try { await fleets.vehicleAction(fleet.id, vehicleId, retired ? "reactivate" : "retire"); toast(retired ? "Vehicle reactivated" : "Vehicle retired"); v.reload(); } catch (e) { toast((e as Error).message); } }}>{retired ? "Reactivate" : "Retire"}</Button> : undefined} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Documents">
          {vehicle.documents?.status === "incomplete" && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">This vehicle can&apos;t be assigned until every required document is uploaded and valid.</p>}
          {docs.length === 0 ? <p className="text-sm text-muted">No documents yet.</p> : (
            <ul className="divide-y divide-slate-100">
              {docs.map((d) => (
                <li key={d.type} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
                  <span className="flex-1 font-semibold">{d.label ?? label(d.type)}{d.required ? <span className="ml-1 text-xs font-normal text-muted">required</span> : null}</span>
                  <span className="text-xs text-muted">{d.expiresAt ? `Expires ${date(d.expiresAt, m)}` : ""}</span>
                  <Badge tone={docTone(d.state)}>{docText[d.state ?? "missing"] ?? label(d.state)}</Badge>
                </li>
              ))}
            </ul>
          )}
          {manage && !retired && (
            <form className="mt-5 grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
              e.preventDefault(); if (!file || !docType) return; setBusy(true);
              try { const uploadId = await upload(file); await fleets.addDocument(fleet.id, vehicleId, { type: docType, uploadId, expiresAt: expires || undefined }); toast("Document added"); setFile(null); setExpires(""); setDocType(""); v.reload(); }
              catch (err) { toast((err as Error).message); } finally { setBusy(false); }
            }}>
              <Field label="Document"><select required value={docType} onChange={(e) => setDocType(e.target.value)} className={inputClass}><option value="">Choose</option>{(types.data?.types ?? docs.map((d) => ({ type: d.type, label: d.label ?? label(d.type), required: !!d.required, expires: true }))).map((t) => <option key={t.type} value={t.type}>{t.label}{t.required ? "" : " (optional)"}</option>)}</select></Field>
              {needsExpiry && <Field label="Expiry date"><input type="date" required={chosenType?.expires === true} value={expires} onChange={(e) => setExpires(e.target.value)} className={inputClass} /></Field>}
              <div className="sm:col-span-2"><input type="file" aria-label="Document file" accept="application/pdf,image/jpeg,image/png,image/webp,image/heic" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" /></div>
              <div className="sm:col-span-2"><Button type="submit" small busy={busy} disabled={!file || !docType}>Upload document</Button></div>
            </form>
          )}
          {types.data && <p className="mt-3 text-xs text-muted">We remind you {types.data.expiryWarningDays} days before a document expires.</p>}
        </Panel>
        <Panel title="Details">
          <dl className="grid grid-cols-[8rem_1fr] gap-y-3 text-sm">
            <dt className="text-muted">Status</dt><dd><Badge tone={retired ? "gray" : "green"}>{label(vehicle.status ?? "active")}</Badge></dd>
            <dt className="text-muted">Type</dt><dd>{label(vehicle.vehicleType ?? "car")}</dd>
            <dt className="text-muted">Colour</dt><dd>{vehicle.colour ?? "—"}</dd>
            <dt className="text-muted">Year</dt><dd>{vehicle.year ?? "—"}</dd>
            <dt className="text-muted">Can be assigned</dt><dd>{vehicle.eligible ? "Yes" : "No"}</dd>
            {vehicle.assist && <><dt className="text-muted">Sanga Assist</dt><dd><AssistLine a={vehicle.assist} m={m} /></dd></>}
            <dt className="text-muted">Driver</dt><dd>{vehicle.assignedDriverId ? <a className="text-brand-700 hover:underline" href={fleetHref("drivers", { id: vehicle.assignedDriverId })}>{roster.driverName(vehicle.assignedDriverId)}</a> : "Not assigned"}</dd>
          </dl>
          <div className="mt-4"><Button small variant="ghost" href={fleetHref("assignments", { vehicleId })}>Assignment history</Button></div>
        </Panel>
      </div>
    </>
  );
}

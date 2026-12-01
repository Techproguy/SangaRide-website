"use client";

import { Upload, UserPlus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { activeMembers, canManage, groups, memberName, misc, pendingInvites, type Member, type OverLimitAction, type Permissions } from "@/lib/business-portal/api";
import { dateTime, label, money, normalisePhone, type Market } from "@/lib/business-portal/format";
import { useBusiness, usePortal } from "../PortalProvider";
import { Badge, Button, Dialog, Empty, ErrorNote, Field, PageHeader, Panel, Table, inputClass, portalHref, useLoad, useToast } from "../ui";

const permissionLabels: Record<keyof Permissions, { title: string; text: string }> = {
  bookRides: { title: "Book business rides", text: "Can choose the business when booking in the app." },
  bookForOthers: { title: "Book for others", text: "Can book business rides for other people." },
  useWallet: { title: "Use the company wallet", text: "Rides can be paid from the company wallet." },
  viewHistory: { title: "See business ride history", text: "Can see rides booked on the business." },
};

const overLimitLabels: Record<OverLimitAction, string> = {
  ask_approval: "Ask an admin to approve",
  block: "Block the ride",
  own_wallet: "Pay from their own wallet",
};

export function People() {
  const business = useBusiness();
  const { refresh, market } = usePortal();
  const params = useSearchParams();
  const selectedId = params.get("member");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const members = activeMembers(business);
  const invites = pendingInvites(business);
  const selected = business.members.find((m) => m.id === selectedId) ?? null;

  if (!canManage(business)) return <Empty title="Only admins can manage people" text="Ask an admin of this business for access." />;
  if (selected) return <MemberDetail member={selected} />;

  return (
    <>
      <PageHeader
        title="People"
        description="Everyone who can book rides on the business. People join with their own Sanga Ride account."
        actions={<>
          <Button variant="secondary" onClick={() => setCsvOpen(true)}><Upload className="h-4 w-4" />Invite from CSV</Button>
          <Button onClick={() => setInviteOpen(true)}><UserPlus className="h-4 w-4" />Invite</Button>
        </>}
      />
      <Panel title={`Members (${members.length})`}>
        <Table head={["Name", "Phone", "Role", "Monthly limit", "Company wallet", ""]}>
          {members.map((m) => (
            <tr key={m.id} className="hover:bg-surface">
              <td className="px-5 py-3 font-semibold">{memberName(m)}{m.roleTitle && <span className="block text-xs font-normal text-muted">{m.roleTitle}</span>}</td>
              <td className="px-5 py-3 text-muted">{m.user?.phone ?? "—"}</td>
              <td className="px-5 py-3"><Badge tone={m.role === "member" ? "gray" : "blue"}>{label(m.role)}</Badge></td>
              <td className="px-5 py-3">{m.monthlySpendLimit === null ? "No limit" : money(m.monthlySpendLimit, market)}</td>
              <td className="px-5 py-3">{m.permissions.useWallet ? "Yes" : "No"}</td>
              <td className="px-5 py-3 text-right"><Button small variant="secondary" href={portalHref("people", { member: m.id })}>Manage</Button></td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Panel title={`Invitations (${invites.length})`} className="mt-6">
        {invites.length === 0 ? <p className="text-sm text-muted">No pending invitations.</p> : (
          <Table head={["Name or phone", "Invited", "Status", ""]}>
            {invites.map((m) => <InviteRow key={m.id} member={m} market={market} onChange={refresh} />)}
          </Table>
        )}
      </Panel>
      <InviteDialog open={inviteOpen} onClose={() => setInviteOpen(false)} />
      <CsvInviteDialog open={csvOpen} onClose={() => setCsvOpen(false)} />
    </>
  );
}

function InviteRow({ member, market, onChange }: { member: Member; market: Market; onChange: () => Promise<void> }) {
  const business = useBusiness();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <tr>
      <td className="px-5 py-3 font-semibold">{memberName(member)}</td>
      <td className="px-5 py-3 text-muted">{dateTime(member.invitedAt ?? member.joinedAt, market)}</td>
      <td className="px-5 py-3"><Badge>Invited</Badge></td>
      <td className="px-5 py-3 text-right">
        <Button small variant="danger" busy={busy} onClick={async () => {
          setBusy(true);
          try { await groups.cancelInvite(business.id, member.id); toast("Invitation cancelled"); await onChange(); }
          catch (e) { toast((e as Error).message); setBusy(false); }
        }}>Cancel</Button>
      </td>
    </tr>
  );
}

function InviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const business = useBusiness();
  const { refresh, market } = usePortal();
  const toast = useToast();
  const [phone, setPhone] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open={open} onClose={onClose} title="Invite someone">
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await groups.invite(business.id, { phone: normalisePhone(phone, market), role: title.trim() || undefined });
          toast("Invitation sent");
          setPhone(""); setTitle("");
          await refresh();
          onClose();
        } catch (err) { setError((err as Error).message); }
        finally { setBusy(false); }
      }}>
        <p className="text-sm text-muted">They get an invitation in the Sanga Ride app and join with their own account. You can set their limits after they join.</p>
        <Field label="Phone number" hint={market === "NG" ? "e.g. 0803 123 4567 or +234…" : "e.g. (555) 000-0000 or +1…"}>
          <input required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Job title (optional)"><input maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></Field>
        {error && <ErrorNote error={error} />}
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" busy={busy}>Send invitation</Button></div>
      </form>
    </Dialog>
  );
}

/** Invites many people from a CSV with a "phone" column (and optional "title"), one call each. */
function CsvInviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const business = useBusiness();
  const { refresh, market } = usePortal();
  const [rows, setRows] = useState<{ phone: string; title: string; status: "ready" | "invalid" | "sent" | "failed"; note?: string }[]>([]);
  const [busy, setBusy] = useState(false);

  function parse(text: string) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const header = lines[0]?.toLowerCase().split(",").map((h) => h.trim()) ?? [];
    const hasHeader = header.includes("phone");
    const phoneAt = hasHeader ? header.indexOf("phone") : 0;
    const titleAt = hasHeader ? header.indexOf("title") : 1;
    setRows((hasHeader ? lines.slice(1) : lines).slice(0, 200).map((line) => {
      const cells = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const phone = normalisePhone(cells[phoneAt] ?? "", market);
      const valid = /^\+\d{10,15}$/.test(phone);
      return { phone, title: titleAt >= 0 ? cells[titleAt] ?? "" : "", status: valid ? "ready" : "invalid", note: valid ? undefined : "Not a valid phone number" };
    }));
  }

  async function send() {
    setBusy(true);
    const next = [...rows];
    for (let i = 0; i < next.length; i++) {
      if (next[i].status !== "ready") continue;
      try { await groups.invite(business.id, { phone: next[i].phone, role: next[i].title || undefined }); next[i] = { ...next[i], status: "sent" }; }
      catch (e) { next[i] = { ...next[i], status: "failed", note: (e as Error).message }; }
      setRows([...next]);
    }
    setBusy(false);
    await refresh();
  }

  const ready = rows.filter((r) => r.status === "ready").length;
  return (
    <Dialog open={open} onClose={() => { setRows([]); onClose(); }} title="Invite from a CSV file">
      <div className="space-y-4">
        <p className="text-sm text-muted">Use a CSV with a <code>phone</code> column and an optional <code>title</code> column. Up to 200 people at a time.</p>
        <input type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) parse(await f.text()); }} className="block w-full text-sm" />
        {rows.length > 0 && (
          <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, i) => (
                  <tr key={`${r.phone}-${i}`}>
                    <td className="px-3 py-2">{r.phone}</td>
                    <td className="px-3 py-2 text-muted">{r.title}</td>
                    <td className="px-3 py-2"><Badge tone={r.status === "sent" ? "green" : r.status === "ready" ? "blue" : "red"}>{label(r.status)}</Badge>{r.note && <span className="block text-xs text-muted">{r.note}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => { setRows([]); onClose(); }}>Close</Button>
          <Button onClick={() => void send()} busy={busy} disabled={!ready}>Send {ready || ""} invitation{ready === 1 ? "" : "s"}</Button>
        </div>
      </div>
    </Dialog>
  );
}

function MemberDetail({ member }: { member: Member }) {
  const business = useBusiness();
  const { refresh, market, me } = usePortal();
  const toast = useToast();
  const [permissions, setPermissions] = useState<Permissions>(member.permissions);
  const [limit, setLimit] = useState(member.monthlySpendLimit === null ? "" : String(member.monthlySpendLimit));
  const [overLimit, setOverLimit] = useState<OverLimitAction>(member.overLimitAction);
  type EditableRole = "admin" | "booker" | "approver" | "finance" | "member";
  const [role, setRole] = useState<EditableRole>((["admin", "booker", "approver", "finance", "member"].includes(member.role) ? member.role : member.role === "owner" ? "admin" : "member") as EditableRole);
  const [perDay, setPerDay] = useState(member.limits?.ridesPerDay ? String(member.limits.ridesPerDay) : "");
  const [useHours, setUseHours] = useState(Boolean(member.limits?.timeWindow));
  const [startH, setStartH] = useState(member.limits?.timeWindow?.startHour ?? 6);
  const [endH, setEndH] = useState(member.limits?.timeWindow?.endHour ?? 22);
  const [types, setTypes] = useState<string[]>(member.limits?.rideTypes ?? []);
  const classes = useLoad(() => misc.rideClasses().catch(() => []), []);
  const [title, setTitle] = useState(member.roleTitle ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMe = member.userId === me?.id;
  const admins = activeMembers(business).filter((m) => m.role === "admin" || m.role === "owner");
  const lastAdmin = (member.role === "admin" || member.role === "owner") && admins.length <= 1;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await groups.updateMember(business.id, member.id, {
        permissions,
        monthlySpendLimit: limit.trim() === "" ? null : Number(limit),
        overLimitAction: overLimit,
        roleTitle: title.trim() || undefined,
        limits: { ridesPerDay: perDay ? Number(perDay) : null, timeWindow: useHours ? { startHour: startH, endHour: endH } : null, rideTypes: types.length ? types : null },
        ...(isMe || lastAdmin ? {} : { role }),
      });
      toast("Changes saved");
      await refresh();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!window.confirm(`Remove ${memberName(member)} from ${business.name}? Their past rides stay in your history.`)) return;
    setBusy(true);
    try { await groups.removeMember(business.id, member.id); toast("Member removed"); await refresh(); window.history.replaceState(null, "", portalHref("people")); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <>
      <PageHeader title={memberName(member)} description={member.user?.phone ?? undefined} back={{ label: "People", href: portalHref("people") }} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Panel title="What they can do">
            <div className="space-y-3">
              {(Object.keys(permissionLabels) as (keyof Permissions)[]).map((key) => (
                <label key={key} className="flex min-h-11 cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={permissions[key]} onChange={(e) => setPermissions({ ...permissions, [key]: e.target.checked })} className="mt-1 h-4 w-4 accent-brand-600" />
                  <span><span className="block text-sm font-semibold">{permissionLabels[key].title}</span><span className="block text-xs text-muted">{permissionLabels[key].text}</span></span>
                </label>
              ))}
            </div>
          </Panel>
          <Panel title="Spending">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Monthly limit (${market === "US" ? "USD" : "NGN"})`} hint="Leave empty for no limit.">
                <input inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value.replace(/[^\d.]/g, ""))} className={inputClass} />
              </Field>
              <Field label="When a ride goes over the limit">
                <select value={overLimit} onChange={(e) => setOverLimit(e.target.value as OverLimitAction)} className={inputClass}>
                  {(Object.keys(overLimitLabels) as OverLimitAction[]).map((k) => <option key={k} value={k}>{overLimitLabels[k]}</option>)}
                </select>
              </Field>
            </div>
          </Panel>
          <Panel title="Ride rules for this person">
            <p className="text-xs text-muted">On top of the company policy. Leave empty to follow the company policy only.</p>
            <div className="mt-4 space-y-4">
              <div className="max-w-xs"><Field label="Rides per day"><input inputMode="numeric" value={perDay} onChange={(e) => setPerDay(e.target.value.replace(/\D/g, "").slice(0, 3))} className={inputClass} /></Field></div>
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={useHours} onChange={(e) => setUseHours(e.target.checked)} className="h-4 w-4 accent-brand-600" />Only between certain hours</label>
              {useHours && (
                <div className="flex flex-wrap gap-3">
                  <Field label="From"><select value={startH} onChange={(e) => setStartH(Number(e.target.value))} className={inputClass}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select></Field>
                  <Field label="Until"><select value={endH} onChange={(e) => setEndH(Number(e.target.value))} className={inputClass}>{Array.from({ length: 24 }, (_, h) => h + 1).map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select></Field>
                </div>
              )}
              <div>
                <p className="text-sm font-semibold">Ride classes they can book</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(classes.data ?? []).map((c) => (
                    <label key={c.code} className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold ${types.includes(c.code) ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200"}`}>
                      <input type="checkbox" className="sr-only" checked={types.includes(c.code)} onChange={(e) => setTypes(e.target.checked ? [...types, c.code] : types.filter((x) => x !== c.code))} />{c.name}
                    </label>
                  ))}
                </div>
              </div>
              <p className="text-xs text-muted">Approved places are still waiting on the Sanga Ride API.</p>
            </div>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Role">
            <div className="space-y-4">
              <Field label="Access" hint={isMe ? "You can't change your own role." : lastAdmin ? "Every business needs at least one admin." : undefined}>
                <select value={role} disabled={isMe || lastAdmin} onChange={(e) => setRole(e.target.value as EditableRole)} className={inputClass}>
                  <option value="member">Member: books their own business rides</option>
                  <option value="booker">Booker: books for others</option>
                  <option value="approver">Approver: reviews over-limit rides</option>
                  <option value="finance">Finance: sees money, statements and reports</option>
                  <option value="admin">Admin: manages everything</option>
                </select>
              </Field>
              <Field label="Job title"><input maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></Field>

            </div>
          </Panel>
          {error && <ErrorNote error={error} />}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void save()} busy={busy}>Save changes</Button>
            {!isMe && <Button variant="danger" onClick={() => void remove()} disabled={busy || lastAdmin}>Remove</Button>}
          </div>
          <Button variant="ghost" href={portalHref("rides", { member: member.id })}>See their rides</Button>
        </div>
      </div>
    </>
  );
}

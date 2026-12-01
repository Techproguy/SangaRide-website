"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { activeMembers, can, canManage, downloadHref, groups, memberName, misc, uploadDocument, type GroupRide } from "@/lib/business-portal/api";
import { dateTime, downloadCsv, label, money } from "@/lib/business-portal/format";
import { support as supportFacts } from "@/lib/platform";
import { useBusiness, usePortal } from "../PortalProvider";
import { exportRides } from "./Rides";
import { Badge, Button, ComingSoon, Empty, ErrorNote, Field, Loading, PageHeader, Panel, Table, inputClass, portalHref, useLoad, useToast } from "../ui";

const overLimitText = { ask_approval: "Ask for approval", block: "Block", own_wallet: "Own wallet" } as const;

const hours = Array.from({ length: 25 }, (_, h) => h);

export function Policies() {
  const business = useBusiness();
  const { market, refresh } = usePortal();
  const toast = useToast();
  const classes = useLoad(() => misc.rideClasses().catch(() => []), []);
  const recent = useLoad(() => groups.rides(business.id, { page: 1, limit: 100 }), [business.id]);
  const p = business.policy ?? {};
  const [allowed, setAllowed] = useState<string[]>(p.allowedClasses ?? business.company?.policyAllowedClasses ?? []);
  const [useHours, setUseHours] = useState(Boolean(p.timeWindow));
  const [start, setStart] = useState(p.timeWindow?.startHour ?? 6);
  const [endH, setEndH] = useState(p.timeWindow?.endHour ?? 22);
  const [perDay, setPerDay] = useState(p.ridesPerDay ? String(p.ridesPerDay) : "");
  const [busy, setBusy] = useState(false);
  if (!canManage(business)) return <Empty title="Only admins can manage policies" />;
  const purposes = Array.from(new Set((recent.data?.rides ?? []).map((r) => r.purpose ?? r.business?.purpose).filter(Boolean) as string[])).slice(0, 20);

  async function save() {
    setBusy(true);
    try {
      await groups.update(business.id, { policy: { allowedClasses: allowed.length ? allowed : null, timeWindow: useHours ? { startHour: start, endHour: endH } : null, ridesPerDay: perDay ? Number(perDay) : null } });
      toast("Policy saved. It applies to every business booking.");
      await refresh();
    } catch (e) { toast((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Policies" description="Company-wide rules for business rides, enforced by Sanga Ride on every business booking (in the app and here). Per-person limits are set in People." />
      <div className="space-y-6">
        <Panel title="Company ride policy">
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold">Allowed ride classes</p>
              <p className="text-xs text-muted">Leave all unticked to allow every class.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(classes.data ?? []).map((c) => (
                  <label key={c.code} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold ${allowed.includes(c.code) ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200"}`}>
                    <input type="checkbox" className="sr-only" checked={allowed.includes(c.code)} onChange={(e) => setAllowed(e.target.checked ? [...allowed, c.code] : allowed.filter((x) => x !== c.code))} />{c.name}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={useHours} onChange={(e) => setUseHours(e.target.checked)} className="h-4 w-4 accent-brand-600" />Only allow business rides between certain hours</label>
              {useHours && (
                <div className="mt-2 flex flex-wrap items-end gap-3">
                  <Field label="From"><select value={start} onChange={(e) => setStart(Number(e.target.value))} className={inputClass}>{hours.slice(0, 24).map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select></Field>
                  <Field label="Until"><select value={endH} onChange={(e) => setEndH(Number(e.target.value))} className={inputClass}>{hours.slice(1).map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select></Field>
                </div>
              )}
            </div>
            <div className="max-w-xs"><Field label="Rides per person per day" hint="Leave empty for no daily limit."><input inputMode="numeric" value={perDay} onChange={(e) => setPerDay(e.target.value.replace(/\D/g, "").slice(0, 3))} className={inputClass} /></Field></div>
            <Button onClick={() => void save()} busy={busy}>Save policy</Button>
          </div>
        </Panel>
        <Panel title="Spending limits by person" action={<Button small variant="secondary" href={portalHref("people")}>Edit in People</Button>}>
          <Table head={["Person", "Role", "Monthly limit", "Over the limit", "Company wallet"]}>
            {activeMembers(business).map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3 font-semibold"><a className="hover:underline" href={portalHref("people", { member: m.id })}>{memberName(m)}</a></td>
                <td className="px-5 py-3">{label(m.role)}</td>
                <td className="px-5 py-3">{m.monthlySpendLimit === null ? "No limit" : money(m.monthlySpendLimit, market)}</td>
                <td className="px-5 py-3">{overLimitText[m.overLimitAction] ?? label(m.overLimitAction)}</td>
                <td className="px-5 py-3">{m.permissions.useWallet ? "Yes" : "No"}</td>
              </tr>
            ))}
          </Table>
        </Panel>
        <Panel title="Trip purposes in use">
          {recent.loading ? <Loading /> : purposes.length ? <div className="flex flex-wrap gap-2">{purposes.map((x) => <Badge key={x}>{x}</Badge>)}</div> : <p className="text-sm text-muted">Purposes your people enter when booking will show up here.</p>}
        </Panel>
        <ComingSoon title="Approved places, purpose list and cost centres" text="Limiting rides to approved places, a managed list of purposes and cost centres are still waiting on the Sanga Ride API." />
      </div>
    </>
  );
}

export function Reports() {
  const business = useBusiness();
  const { market } = usePortal();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [from, setFrom] = useState(() => new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  if (!can(business, "reports")) return <Empty title="Only admins and finance can export reports" />;

  async function allRides() {
    const out: GroupRide[] = [];
    for (let page = 1; page <= 40; page++) {
      const res = await groups.rides(business.id, { page, limit: 100 });
      out.push(...res.rides);
      if (!res.meta?.hasMore || !res.rides.length) break;
    }
    return out;
  }

  async function run(kind: "rides" | "wallet" | "people") {
    setBusy(kind);
    try {
      if (kind === "rides") exportRides(await allRides(), business.name, market);
      if (kind === "wallet") {
        const res = await groups.transactions(business.id, 1, 100);
        downloadCsv(`${business.name.replace(/\W+/g, "-").toLowerCase()}-wallet.csv`, [["Date", "Description", "Type", "Reference", "Status", "Amount"], ...res.transactions.map((t) => [t.createdAt, t.description ?? t.title ?? "", t.type ?? t.kind ?? "", t.reference ?? "", t.status ?? "", t.amount])]);
      }
      if (kind === "people") {
        downloadCsv(`${business.name.replace(/\W+/g, "-").toLowerCase()}-people.csv`, [["Name", "Phone", "Role", "Job title", "Status", "Monthly limit", "Over limit", "Company wallet", "Book for others", "See history"], ...business.members.map((m) => [memberName(m), m.user?.phone ?? m.phone ?? "", m.role, m.roleTitle ?? "", m.status, m.monthlySpendLimit, m.overLimitAction, m.permissions.useWallet ? "yes" : "no", m.permissions.bookForOthers ? "yes" : "no", m.permissions.viewHistory ? "yes" : "no"])]);
      }
      toast("Export downloaded");
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="Reports" description="Download your business data as CSV for your finance tools." />
      <Panel title="Rides export (from Sanga Ride)" className="mb-6">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} /></Field>
          <Field label="To"><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} /></Field>
          <Button href={downloadHref(business.id, "rides/export", { from, to })}><Download className="h-4 w-4" />Download CSV</Button>
        </div>
        <p className="mt-3 text-xs text-muted">Every ride on the company in this window, with member and purpose. Monthly statements are under Money.</p>
      </Panel>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {([["rides", "All rides", "Every ride with member, purpose, route, fare and status."], ["wallet", "Wallet transactions", "Top-ups and charges on the company wallet."], ["people", "People and limits", "Members, roles, limits and permissions."]] as const).map(([k, t, d]) => (
          <Panel key={k} title={t}>
            <p className="text-sm text-muted">{d}</p>
            <div className="mt-4"><Button variant="secondary" busy={busy === k} onClick={() => void run(k)}><Download className="h-4 w-4" />Download CSV</Button></div>
          </Panel>
        ))}
      </div>
      <div className="mt-6"><ComingSoon title="Spending insights" text="Charts of spending by person, purpose and month, and receipts forwarded to your expense tool." /></div>
    </>
  );
}

export function Support() {
  const { market } = usePortal();
  const toast = useToast();
  const issues = useLoad(() => misc.issues(), []);
  const categories = useLoad(() => misc.issueCategories(), []);
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const list = (Array.isArray(issues.data) ? issues.data : (issues.data as { issues?: unknown[]; items?: unknown[] } | null)?.issues ?? (issues.data as { items?: unknown[] } | null)?.items ?? []) as { id: string; category?: string; title?: string; status?: string; createdAt?: string; reference?: string }[];

  return (
    <>
      <PageHeader title="Support" description={`Our team is available ${supportFacts.hours}. For a problem with a specific ride, open the ride in the Sanga Ride app and tap Report an issue so the trip details come with it.`} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <Panel title="Your reports">
          {issues.loading ? <Loading /> : issues.error ? <ErrorNote error={issues.error} onRetry={issues.reload} /> : (
            <Table head={["Reference", "Topic", "Status", "Opened"]} empty={<Empty title="No reports" text="Reports you send show up here with our replies." />}>
              {list.map((i) => (
                <tr key={i.id}>
                  <td className="px-5 py-3 font-semibold">{i.reference ?? i.id.slice(0, 8)}</td>
                  <td className="px-5 py-3">{i.title ?? label(i.category)}</td>
                  <td className="px-5 py-3">{i.status ? <Badge>{label(i.status)}</Badge> : "—"}</td>
                  <td className="px-5 py-3 text-muted">{dateTime(i.createdAt, market)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel title="Report a problem">
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try { await misc.createIssue(category); toast("Report sent. We'll reply in the app."); setCategory(""); issues.reload(); }
              catch (err) { toast((err as Error).message); }
              finally { setBusy(false); }
            }}>
              <Field label="What's it about?">
                <select required value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                  <option value="">Choose a topic</option>
                  {(categories.data ?? []).map((c) => <option key={c.code} value={c.code}>{c.title}</option>)}
                </select>
              </Field>
              <Button type="submit" busy={busy} disabled={!category}>Send report</Button>
            </form>
          </Panel>
          <Panel title="Email us">
            <a href={`mailto:${supportFacts.email}?subject=Business%20account`} className="text-sm font-semibold text-brand-700 hover:underline">{supportFacts.email}</a>
          </Panel>
          <ComingSoon title="Business support queue" text="Reports from the business portal going to a dedicated business team." />
        </div>
      </div>
    </>
  );
}

export function Settings({ view }: { view: "profile" | "verification" | "audit" | "notifications" }) {
  const business = useBusiness();
  if (!canManage(business) && !(view === "audit" && can(business, "money"))) return <Empty title="Only admins can change settings" />;
  const tabs = [["", "Company"], ["verification", "Verification"], ["notifications", "Notifications"], ["audit", "Audit log"]] as const;
  const active = view === "profile" ? "" : view;
  return (
    <>
      <PageHeader title="Settings" />
      <nav aria-label="Settings" className="mb-6 flex flex-wrap gap-2">
        {tabs.map(([p, t]) => <a key={p} href={portalHref(p ? `settings/${p}` : "settings")} aria-current={active === p ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${active === p ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200"}`}>{t}</a>)}
      </nav>
      {view === "profile" && <CompanyForm />}
      {view === "verification" && <Verification />}
      {view === "notifications" && <ComingSoon title="Business notifications" text="Alerts for approvals waiting, a low wallet balance and your people's trips, by push and email, are waiting on the Sanga Ride API." />}
      {view === "audit" && <AuditLog />}
    </>
  );
}

function CompanyForm() {
  const business = useBusiness();
  const { refresh, market } = usePortal();
  const toast = useToast();
  const c = business.company ?? {};
  const [f, setF] = useState({ name: business.name, legalName: c.legalName ?? "", rcNumber: c.rcNumber ?? "", taxId: c.taxId ?? "", address: c.address ?? "", billingEmail: c.billingEmail ?? "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Panel title="Company">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true);
        try {
          await groups.update(business.id, { name: f.name.trim(), company: { legalName: f.legalName.trim() || undefined, rcNumber: f.rcNumber.trim() || undefined, taxId: f.taxId.trim() || undefined, address: f.address.trim() || undefined, billingEmail: f.billingEmail.trim() || undefined } });
          toast("Company details saved"); await refresh();
        } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
      }}>
        <Field label="Business name"><input required minLength={2} maxLength={150} value={f.name} onChange={set("name")} className={inputClass} /></Field>
        <Field label="Legal name"><input maxLength={200} value={f.legalName} onChange={set("legalName")} className={inputClass} /></Field>
        <Field label={market === "US" ? "Registration number" : "CAC / RC number"}><input maxLength={60} value={f.rcNumber} onChange={set("rcNumber")} className={inputClass} /></Field>
        <Field label={market === "US" ? "EIN" : "Tax ID (TIN)"}><input maxLength={60} value={f.taxId} onChange={set("taxId")} className={inputClass} /></Field>
        <Field label="Address"><input maxLength={255} value={f.address} onChange={set("address")} className={inputClass} /></Field>
        <Field label="Billing email" hint="Statements and receipts can go here."><input type="email" value={f.billingEmail} onChange={set("billingEmail")} className={inputClass} /></Field>
        <div className="sm:col-span-2"><Button type="submit" busy={busy}>Save company details</Button></div>
      </form>
    </Panel>
  );
}

const verificationText: Record<string, string> = {
  unverified: "Not verified yet. Verified businesses can unlock invoicing and higher limits.",
  submitted: "Submitted. Our team is reviewing your documents.",
  more_info: "We need more information. See the note below and send what's asked for.",
  approved: "Verified.",
  rejected: "Not approved. See the note below.",
};

function Verification() {
  const business = useBusiness();
  const { refresh, market } = usePortal();
  const toast = useToast();
  const status = business.verification?.status ?? "unverified";
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const canSubmit = status === "unverified" || status === "more_info" || status === "rejected";
  return (
    <Panel title="Business verification">
      <p className="text-sm"><Badge tone={status === "approved" ? "green" : status === "rejected" ? "red" : status === "unverified" ? "gray" : "amber"}>{label(status)}</Badge></p>
      <p className="mt-2 text-sm text-muted">{verificationText[status] ?? ""}</p>
      {(business.verification?.reason || business.verification?.note) && <p className="mt-3 rounded-xl bg-surface p-3 text-sm">{business.verification?.reason ?? business.verification?.note}</p>}
      {canSubmit && (
        <form className="mt-5 space-y-4" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true);
          try {
            const refs: string[] = [];
            for (const f of files) refs.push(await uploadDocument(f));
            await groups.verify(business.id, refs, note.trim());
            toast("Documents sent for review"); setFiles([]); setNote(""); await refresh();
          } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
        }}>
          <Field label="Documents" hint={market === "US" ? "Articles of incorporation or state registration, and your EIN letter. PDF or photo, up to 6 files, 10 MB each." : "CAC certificate (and status report), and your TIN. PDF or photo, up to 6 files, 10 MB each."}>
            <input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp,image/heic" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 6))} className="block w-full text-sm" />
          </Field>
          <Field label="Note for our team (optional)"><input maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} /></Field>
          <Button type="submit" busy={busy} disabled={!files.length}>Submit for verification</Button>
        </form>
      )}
    </Panel>
  );
}

const auditText: Record<string, string> = {
  "company.created": "Created the business",
  "company.updated": "Changed company details",
  "policy.updated": "Changed the ride policy",
  "member.invited": "Invited",
  "member.joined": "Joined",
  "member.updated": "Changed settings for",
  "member.removed": "Removed",
  "member.role_changed": "Changed the role of",
  "invite.cancelled": "Cancelled an invitation",
  "wallet.topup": "Topped up the wallet",
  "approval.approved": "Approved a ride",
  "approval.declined": "Declined a ride",
  "verification.submitted": "Submitted verification documents",
  "verification.reviewed": "Verification reviewed",
};
const fieldText: Record<string, string> = { permissions: "permissions", monthlySpendLimit: "monthly limit", overLimitAction: "over-limit action", roleTitle: "job title", limits: "ride rules", role: "role" };

function AuditLog() {
  const business = useBusiness();
  const { market } = usePortal();
  const log = useLoad(() => groups.audit(business.id), [business.id]);
  const byUser = new Map(business.members.filter((m) => m.userId).map((m) => [m.userId!, memberName(m)]));
  const byMember = new Map(business.members.map((m) => [m.id, memberName(m)]));
  return (
    <Panel title="Audit log">
      {log.loading ? <Loading /> : log.error ? <ErrorNote error={log.error} onRetry={log.reload} /> : (
        <Table head={["When", "Who", "What"]} empty={<Empty title="Nothing recorded yet" text="Changes to people, roles, limits, policy and the wallet appear here." />}>
          {(log.data ?? []).map((e, i) => {
            const subject = e.subjectType === "member" && e.subjectId ? byMember.get(e.subjectId) : null;
            const fields = Array.isArray(e.detail?.fields) ? (e.detail!.fields as string[]).map((f) => fieldText[f] ?? f).join(", ") : null;
            const what = [auditText[e.action ?? ""] ?? label((e.action ?? "").replace(/\./g, " ")), subject].filter(Boolean).join(" ");
            return (
              <tr key={e.id ?? i}>
                <td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(e.createdAt, market)}</td>
                <td className="px-5 py-3">{(e.actorUserId && byUser.get(e.actorUserId)) ?? "Someone no longer in the business"}</td>
                <td className="px-5 py-3">{what}{fields ? <span className="block text-xs text-muted">{fields}</span> : null}</td>
              </tr>
            );
          })}
        </Table>
      )}
    </Panel>
  );
}

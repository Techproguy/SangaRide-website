"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { activeMembers, canManage, groups, memberName, misc, type GroupRide } from "@/lib/business-portal/api";
import { dateTime, downloadCsv, label, money } from "@/lib/business-portal/format";
import { support as supportFacts } from "@/lib/platform";
import { useBusiness, usePortal } from "../PortalProvider";
import { exportRides } from "./Rides";
import { Badge, Button, ComingSoon, Empty, ErrorNote, Field, Loading, PageHeader, Panel, Table, inputClass, portalHref, useLoad, useToast } from "../ui";

const overLimitText = { ask_approval: "Ask for approval", block: "Block", own_wallet: "Own wallet" } as const;

export function Policies() {
  const business = useBusiness();
  const { market } = usePortal();
  const recent = useLoad(() => groups.rides(business.id, { page: 1, limit: 100 }), [business.id]);
  if (!canManage(business)) return <Empty title="Only admins can manage policies" />;
  const allowed = business.company?.policyAllowedClasses ?? [];
  const purposes = Array.from(new Set((recent.data?.rides ?? []).map((r) => r.purpose ?? r.business?.purpose).filter(Boolean) as string[])).slice(0, 20);

  return (
    <>
      <PageHeader title="Policies" description="How your people can use the business. Limits are set per person and apply in the Sanga Ride app and here." />
      <div className="space-y-6">
        <Panel title="Spending limits by person" action={<Button small variant="secondary" href={portalHref("people")}>Edit in People</Button>}>
          <Table head={["Person", "Monthly limit", "Over the limit", "Company wallet"]}>
            {activeMembers(business).map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3 font-semibold"><a className="hover:underline" href={portalHref("people", { member: m.id })}>{memberName(m)}</a></td>
                <td className="px-5 py-3">{m.monthlySpendLimit === null ? "No limit" : money(m.monthlySpendLimit, market)}</td>
                <td className="px-5 py-3">{overLimitText[m.overLimitAction] ?? label(m.overLimitAction)}</td>
                <td className="px-5 py-3">{m.permissions.useWallet ? "Yes" : "No"}</td>
              </tr>
            ))}
          </Table>
        </Panel>
        <Panel title="Allowed ride classes">
          {allowed.length ? <div className="flex flex-wrap gap-2">{allowed.map((c) => <Badge key={c} tone="blue">{label(c)}</Badge>)}</div> : <p className="text-sm text-muted">All ride classes are allowed.</p>}
          <p className="mt-3 text-xs text-muted">Changing allowed classes after the business is created isn&apos;t supported by the Sanga Ride API yet.</p>
        </Panel>
        <Panel title="Trip purposes in use">
          {recent.loading ? <Loading /> : purposes.length ? <div className="flex flex-wrap gap-2">{purposes.map((p) => <Badge key={p}>{p}</Badge>)}</div> : <p className="text-sm text-muted">Purposes your people enter when booking will show up here.</p>}
        </Panel>
        <ComingSoon title="Ride rules" text="Rules for times of day, approved places, rides per day and per-person ride classes, applied to every business booking. Designed, waiting on the Sanga Ride API." />
        <ComingSoon title="Purpose list and cost centres" text="A managed list of trip purposes and cost centres to choose from when booking." />
      </div>
    </>
  );
}

export function Reports() {
  const business = useBusiness();
  const { market } = usePortal();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  if (!canManage(business)) return <Empty title="Only admins can export reports" />;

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
  const { me, market } = usePortal();
  if (!canManage(business)) return <Empty title="Only admins can change settings" />;
  const tabs = [["", "Company"], ["verification", "Verification"], ["notifications", "Notifications"], ["audit", "Audit log"]] as const;
  const active = view === "profile" ? "" : view;

  return (
    <>
      <PageHeader title="Settings" />
      <nav aria-label="Settings" className="mb-6 flex flex-wrap gap-2">
        {tabs.map(([p, t]) => <a key={p} href={portalHref(p ? `settings/${p}` : "settings")} aria-current={active === p ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${active === p ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200"}`}>{t}</a>)}
      </nav>
      {view === "profile" && (
        <Panel title="Company">
          <dl className="grid grid-cols-[10rem_1fr] gap-y-3 text-sm">
            <dt className="text-muted">Business name</dt><dd className="font-semibold">{business.name}</dd>
            <dt className="text-muted">Registration number</dt><dd>{business.company?.rcNumber ?? "—"}</dd>
            <dt className="text-muted">Address</dt><dd>{business.company?.address ?? "—"}</dd>
            <dt className="text-muted">Market</dt><dd>{market === "US" ? "United States (USD)" : "Nigeria (NGN)"}</dd>
            <dt className="text-muted">Your role</dt><dd>{label(business.me.role)}</dd>
            <dt className="text-muted">Signed in as</dt><dd>{me ? `${me.firstName} ${me.lastName} · ${me.phone}` : "—"}</dd>
          </dl>
          <p className="mt-4 text-xs text-muted">Editing company details isn&apos;t supported by the Sanga Ride API yet. Contact {supportFacts.email} to change them.</p>
        </Panel>
      )}
      {view === "verification" && <ComingSoon title="Business verification" text="Submit your CAC/RC documents (Nigeria) or EIN and state registration (US) for review. Verified businesses will unlock invoicing and higher limits." />}
      {view === "notifications" && <ComingSoon title="Business notifications" text="Alerts for approvals waiting, a low wallet balance and your people's trips, by push and email." />}
      {view === "audit" && <ComingSoon title="Audit log" text="A record of who changed which limit, role, permission or wallet item, and when." />}
    </>
  );
}

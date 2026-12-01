"use client";

import { Download, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { can, canManage, downloadHref, groups, type TopUp, type Transaction } from "@/lib/business-portal/api";
import { dateTime, downloadCsv, label, money, type Market } from "@/lib/business-portal/format";
import { useBusiness, usePortal } from "../PortalProvider";
import { Badge, Button, ComingSoon, Empty, ErrorNote, Field, Loading, PageHeader, Panel, Stat, Table, inputClass, portalHref, useLoad, useToast } from "../ui";

const txAmount = (t: Transaction) => (t.direction === "debit" || (t.type ?? t.kind ?? "").match(/ride|debit|charge|payment/) ? -Math.abs(t.amount) : t.amount);

export function Money({ view }: { view: "wallet" | "top-up" | "statements" }) {
  const business = useBusiness();
  if (!can(business, "money") && !business.me.permissions.useWallet) return <Empty title="You don't have access to the company wallet" text="Ask an admin of this business for access." />;
  if (view === "top-up") return <TopUpScreen />;
  if (view === "statements") return <Statements />;
  return <WalletScreen />;
}

function WalletScreen() {
  const business = useBusiness();
  const { market } = usePortal();
  const wallet = useLoad(() => groups.wallet(business.id), [business.id]);
  const tx = useLoad(() => groups.transactions(business.id, 1, 100), [business.id]);
  const topUps = useLoad(() => groups.topUps(business.id), [business.id]);
  const admin = canManage(business);
  const items = tx.data?.transactions ?? [];

  return (
    <>
      <PageHeader
        title="Money"
        description="The company wallet pays for business rides. Only admins can add money."
        actions={<>
          <Button variant="secondary" href={portalHref("money/statements")}>Statements</Button>
          <Button variant="secondary" onClick={() => exportTx(items, business.name, market)} disabled={!items.length}><Download className="h-4 w-4" />Export CSV</Button>
          {admin && <Button href={portalHref("money/top-up")}>Top up</Button>}
        </>}
      />
      {wallet.loading ? <Loading /> : wallet.error ? <ErrorNote error={wallet.error} onRetry={wallet.reload} /> : wallet.data && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Balance" value={money(wallet.data.balance, market, wallet.data.currency)} tone={wallet.data.balance <= 0 ? "warn" : "default"} />
          <Stat label="Outstanding" value={money(wallet.data.outstandingBalance, market, wallet.data.currency)} hint="Amounts owed on rides not yet settled" />
          <Stat label="Top-ups" value={topUps.data?.topUps.length ?? "…"} hint="All time" />
        </div>
      )}
      <Panel title="Transactions" className="mt-6">
        {tx.loading ? <Loading /> : tx.error ? <ErrorNote error={tx.error} onRetry={tx.reload} /> : (
          <Table head={["Date", "Description", "Reference", "Status", "Amount"]} empty={<Empty title="No transactions yet" text="Top-ups and ride charges show up here." />}>
            {items.map((t) => (
              <tr key={t.id}>
                <td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(t.createdAt, market)}</td>
                <td className="px-5 py-3">{t.description ?? t.title ?? label(t.type ?? t.kind)}</td>
                <td className="px-5 py-3 text-muted">{t.reference ?? "—"}</td>
                <td className="px-5 py-3">{t.status ? <Badge>{label(t.status)}</Badge> : "—"}</td>
                <td className={`px-5 py-3 text-right font-semibold ${txAmount(t) < 0 ? "" : "text-emerald-700"}`}>{money(txAmount(t), market, t.currency)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}

function exportTx(items: Transaction[], name: string, market: Market) {
  downloadCsv(`${name.replace(/\W+/g, "-").toLowerCase()}-wallet.csv`, [
    ["Date", "Description", "Type", "Reference", "Status", "Amount", "Currency"],
    ...items.map((t) => [t.createdAt, t.description ?? t.title ?? "", t.type ?? t.kind ?? "", t.reference ?? "", t.status ?? "", txAmount(t), t.currency ?? (market === "US" ? "USD" : "NGN")]),
  ]);
}

function TopUpScreen() {
  const business = useBusiness();
  const { market } = usePortal();
  const toast = useToast();
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [topUp, setTopUp] = useState<TopUp | null>(null);
  const value = Number(amount);
  const min = market === "US" ? 5 : 100;

  // Follow a started top-up until it settles.
  // Checks for up to 30 minutes, slowing down over time, then stops and asks to check later.
  const [checks, setChecks] = useState(0);
  useEffect(() => {
    if (!topUp || !["pending", "processing", "awaiting_transfer", "requires_action"].includes(topUp.status) || checks >= 60) return;
    const t = window.setTimeout(() => {
      groups.topUpStatus(business.id, topUp.id).then((next) => {
        setTopUp(next);
        if (next.status === "succeeded" || next.status === "successful" || next.status === "completed") toast("Money added to the company wallet");
      }).catch(() => null).finally(() => setChecks((c) => c + 1));
    }, Math.min(5000 + checks * 1000, 30_000));
    return () => window.clearTimeout(t);
  }, [topUp, business.id, toast, checks]);

  if (!canManage(business)) return <Empty title="Only admins can top up the wallet" />;

  return (
    <>
      <PageHeader title="Top up the company wallet" back={{ label: "Money", href: portalHref("money") }} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title={topUp ? "Finish your top-up" : "Amount"}>
          {!topUp ? (
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError(null);
              try { setTopUp(await groups.topUp(business.id, value)); }
              catch (err) { setError((err as Error).message); }
              finally { setBusy(false); }
            }}>
              <Field label={`Amount (${market === "US" ? "USD" : "NGN"})`} hint={`At least ${money(min, market)}.`}>
                <input inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} className={inputClass} />
              </Field>
              {error && <ErrorNote error={error} />}
              <Button type="submit" busy={busy} disabled={!(value >= min)}>Continue</Button>
            </form>
          ) : (
            <div className="space-y-3 text-sm">
              <p>Status: <Badge>{label(topUp.status)}</Badge></p>
              {topUp.amount !== undefined && <p>Amount: <strong>{money(topUp.amount, market)}</strong></p>}
              {topUp.reference && <p>Reference: <strong>{topUp.reference}</strong></p>}
              {topUp.instructions && <p className="rounded-xl bg-surface p-3">{topUp.instructions}</p>}
              {topUp.action?.message && <p className="text-muted">{topUp.action.message}</p>}
              {safePaymentUrl(topUp.authorizationUrl) && <Button href={safePaymentUrl(topUp.authorizationUrl)!}><ExternalLink className="h-4 w-4" />Continue to payment</Button>}
              <p className="text-xs text-muted">{checks >= 60 ? "Still waiting. Check Money later; the balance updates as soon as the money lands." : "We check every few seconds and update the balance as soon as the money lands. Bank transfers can take a few minutes."}</p>
              <Button variant="secondary" href={portalHref("money")}>Back to Money</Button>
            </div>
          )}
        </Panel>
        <ComingSoon title="Pay by invoice" text="Monthly invoicing on account terms is planned. For now the business pays in advance by topping up the wallet." />
      </div>
    </>
  );
}

/** Only follow payment links that are https; anything else from the API is ignored. */
function safePaymentUrl(url?: string) {
  if (!url) return null;
  try { return new URL(url).protocol === "https:" ? url : null; } catch { return null; }
}

function Statements() {
  const business = useBusiness();
  const { market } = usePortal();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const stmt = useLoad(() => groups.statement(business.id, month), [business.id, month]);
  const totals = (stmt.data?.totals ?? stmt.data?.summary ?? null) as Record<string, number> | null;
  return (
    <>
      <PageHeader title="Statements" description="A monthly statement of every business ride, top-up and adjustment." back={{ label: "Money", href: portalHref("money") }} />
      <Panel>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Month"><input type="month" value={month} max={new Date().toISOString().slice(0, 7)} onChange={(e) => setMonth(e.target.value)} className={inputClass} /></Field>
          <Button variant="secondary" href={downloadHref(business.id, `statements/${month}.pdf`)}><Download className="h-4 w-4" />PDF</Button>
          <Button variant="secondary" href={downloadHref(business.id, `statements/${month}.csv`)}><Download className="h-4 w-4" />CSV</Button>
        </div>
        <div className="mt-6">
          {stmt.loading ? <Loading /> : stmt.error ? <ErrorNote error={stmt.error} onRetry={stmt.reload} /> : totals ? (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(totals).filter(([, v]) => typeof v === "number").map(([k, v]) => (
                <div key={k} className="rounded-xl bg-surface p-4"><dt className="text-xs text-muted">{label(k.replace(/([A-Z])/g, " $1").toLowerCase())}</dt><dd className="mt-1 text-lg font-bold">{/^(rides|trips|count)$|count$/i.test(k) ? v : money(v, market)}</dd></div>
              ))}
            </dl>
          ) : <p className="text-sm text-muted">No statement for this month yet.</p>}
        </div>
      </Panel>
      <div className="mt-6"><ComingSoon title="Tax invoices" text="Invoices with VAT and Nigerian e-invoicing are waiting on a decision about which company bills Nigerian businesses." /></div>
    </>
  );
}

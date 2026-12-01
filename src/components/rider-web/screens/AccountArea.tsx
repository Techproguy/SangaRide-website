"use client";

import { ExternalLink, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { normalisePhone } from "@/components/app-ui/SignInForm";
import { Badge, Button, Empty, ErrorNote, Field, Loading, PageHeader, Panel, Stat, Table, inputClass, useLoad, useToast } from "@/components/app-ui/ui";
import { dateTime, label, money } from "@/lib/business-portal/format";
import { amount, favorites, onTrip, rider, searching, siteLink, type Ride } from "@/lib/rider-web/api";
import { riderHref } from "@/lib/rider-web/routes";
import { companyEmail, support as supportFacts } from "@/lib/platform";
import { useRider } from "../RiderProvider";

// ——— Activity (history, ride detail, receipt, issues, lost items) ———

export function Activity() {
  const id = useSearchParams().get("id");
  const { market } = useRider();
  const [page, setPage] = useState(1);
  const list = useLoad(() => rider.rides(page, 20), [page]);
  if (id) return <RideDetail id={id} />;
  return (
    <>
      <PageHeader title="Activity" description="Your rides and deliveries, newest first." />
      <Panel>
        {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
          <>
            <Table head={["Trip", "Where to", "Fare", "Status", "Date"]} empty={<Empty title="No trips yet" action={<Button href={riderHref()}>Book a ride</Button>} />}>
              {(list.data?.rides ?? []).map((r) => (
                <tr key={r.id} className="hover:bg-surface">
                  <td className="px-5 py-3 font-semibold"><a href={searching(r.status) || onTrip(r.status) ? riderHref("trip", { id: r.id }) : riderHref("activity", { id: r.id })} className="text-brand-700 hover:underline">{r.ref}</a><span className="block text-xs font-normal text-muted">{r.kind === "delivery" ? "Delivery" : r.rideClass?.name ?? "Ride"}</span></td>
                  <td className="max-w-[18rem] truncate px-5 py-3 text-muted">{r.dropoff?.name ?? r.dropoff?.address ?? "—"}</td>
                  <td className="px-5 py-3">{money(r.finalFare ?? r.agreedFare ?? null, market)}</td>
                  <td className="px-5 py-3"><Badge>{label(r.status)}</Badge></td>
                  <td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(r.scheduledFor ?? r.createdAt, market)}</td>
                </tr>
              ))}
            </Table>
            {(page > 1 || list.data?.meta?.hasMore) && (
              <div className="mt-4 flex justify-between"><Button small variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</Button><Button small variant="secondary" disabled={!list.data?.meta?.hasMore} onClick={() => setPage(page + 1)}>Older</Button></div>
            )}
          </>
        )}
      </Panel>
    </>
  );
}

function RideDetail({ id }: { id: string }) {
  const { market, me } = useRider();
  const toast = useToast();
  const ride = useLoad(() => rider.ride(id), [id]);
  const receipt = useLoad(() => rider.receipt(id).catch(() => null), [id]);
  const categories = useLoad(() => rider.issueCategories().catch(() => []), []);
  const [issue, setIssue] = useState("");
  const [issueText, setIssueText] = useState("");
  const [lost, setLost] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  if (ride.loading) return <Loading />;
  if (ride.error || !ride.data) return <ErrorNote error={ride.error ?? "Trip not found"} onRetry={ride.reload} />;
  const r: Ride = ride.data;
  const kind = r.kind === "delivery" ? "delivery" : "ride";
  return (
    <>
      <PageHeader title={r.ref} description={`${r.kind === "delivery" ? "Delivery" : r.rideClass?.name ?? "Ride"} · ${dateTime(r.createdAt, market)}`} back={{ label: "Activity", href: riderHref("activity") }} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Trip">
          <dl className="grid grid-cols-[7rem_1fr] gap-y-3 text-sm">
            <dt className="text-muted">Status</dt><dd><Badge>{label(r.status)}</Badge></dd>
            <dt className="text-muted">Pickup</dt><dd>{r.pickup?.name ?? r.pickup?.address}</dd>
            <dt className="text-muted">Drop-off</dt><dd>{r.dropoff?.name ?? r.dropoff?.address}</dd>
            {r.driver && <><dt className="text-muted">Driver</dt><dd>{r.driver.displayName ?? r.driver.firstName}</dd></>}
            {r.package?.recipient?.name && <><dt className="text-muted">Recipient</dt><dd>{r.package.recipient.name}</dd></>}
          </dl>
        </Panel>
        <Panel title="Receipt" action={r.status === "completed" ? <Button small variant="secondary" onClick={async () => { try { const s = await rider.shareReceipt(id); const url = s.url ?? s.link; if (url) { await navigator.clipboard.writeText(siteLink(url, "receipt")); toast("Receipt link copied"); } } catch (e) { toast((e as Error).message); } }}>Copy link</Button> : undefined}>
          {receipt.loading ? <Loading /> : receipt.data ? (
            <div className="space-y-2 text-sm">
              {(receipt.data.lines ?? []).map((l) => <div key={l.code + l.label} className="flex justify-between"><span className="text-muted">{l.label}</span><span>{money(amount(l.amount), market)}</span></div>)}
              <div className="flex justify-between border-t border-slate-100 pt-2 font-bold"><span>Total paid</span><span>{money(amount(receipt.data.totalPaid), market)}</span></div>
              {receipt.data.payment?.display && <p className="text-xs text-muted">{receipt.data.payment.display}</p>}
            </div>
          ) : <p className="text-sm text-muted">The receipt appears here once the trip is complete.</p>}
        </Panel>
        <Panel title="Report a problem">
          <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setBusy("issue"); try { await rider.reportIssue(id, issue, issueText); toast("Report sent. We'll reply in Help."); setIssue(""); setIssueText(""); } catch (err) { toast((err as Error).message); } finally { setBusy(null); } }}>
            <Field label="What happened?">
              <select required value={issue} onChange={(e) => setIssue(e.target.value)} className={inputClass}>
                <option value="">Choose</option>
                {(categories.data ?? []).filter((c) => !c.appliesTo || c.appliesTo.includes(kind)).map((c) => <option key={c.code} value={c.code}>{c.title}</option>)}
              </select>
            </Field>
            <Field label="Details (optional)"><input maxLength={1000} value={issueText} onChange={(e) => setIssueText(e.target.value)} className={inputClass} /></Field>
            <Button type="submit" small busy={busy === "issue"} disabled={!issue}>Send report</Button>
          </form>
        </Panel>
        {r.status === "completed" && (
          <Panel title="Left something behind?">
            <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setBusy("lost"); try { await rider.lostItem(id, lost.trim(), me?.phone ? normalisePhone(me.phone, market) : undefined); toast("We've told the driver and will keep you updated."); setLost(""); } catch (err) { toast((err as Error).message); } finally { setBusy(null); } }}>
              <Field label="Describe the item"><input minLength={3} maxLength={1000} required value={lost} onChange={(e) => setLost(e.target.value)} placeholder="e.g. Black backpack on the back seat" className={inputClass} /></Field>
              <Button type="submit" small busy={busy === "lost"} disabled={lost.trim().length < 3}>Report lost item</Button>
            </form>
          </Panel>
        )}
      </div>
    </>
  );
}

// ——— Wallet ———

export function WalletScreen() {
  const { market } = useRider();
  const toast = useToast();
  const wallet = useLoad(() => rider.wallet(), []);
  const [value, setValue] = useState("");
  const [topUp, setTopUp] = useState<{ status: string; authorizationUrl?: string; instructions?: string; reference?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const min = market === "US" ? 5 : 100;
  const safeUrl = (u?: string) => { try { return u && new URL(u).protocol === "https:" ? u : null; } catch { return null; } };
  return (
    <>
      <PageHeader title="Wallet" description="Pay for rides and deliveries from your Sanga Ride wallet. Refunds and credits land here too." />
      {wallet.loading ? <Loading /> : wallet.error ? <ErrorNote error={wallet.error} onRetry={wallet.reload} /> : wallet.data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3"><Stat label="Balance" value={money(wallet.data.balance, market, wallet.data.currency)} /><Stat label="Outstanding" value={money(wallet.data.outstandingBalance, market, wallet.data.currency)} hint="Owed from earlier trips" /></div>
            <Panel title="Recent activity">
              <Table head={["Date", "Description", "Amount"]} empty={<Empty title="No transactions yet" />}>
                {wallet.data.recentTransactions.map((t) => (
                  <tr key={t.id}><td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(t.createdAt, market)}</td><td className="px-5 py-3">{t.description ?? label(t.kind ?? t.type)}</td><td className={`px-5 py-3 text-right font-semibold ${t.direction === "credit" ? "text-emerald-700" : ""}`}>{t.direction === "debit" ? "−" : "+"}{money(t.amount, market)}</td></tr>
                ))}
              </Table>
            </Panel>
          </div>
          <Panel title="Top up">
            {topUp ? (
              <div className="space-y-3 text-sm">
                <p>Status: <Badge>{label(topUp.status)}</Badge></p>
                {topUp.reference && <p>Reference: <strong>{topUp.reference}</strong></p>}
                {topUp.instructions && <p className="rounded-xl bg-surface p-3">{topUp.instructions}</p>}
                {safeUrl(topUp.authorizationUrl) && <Button href={safeUrl(topUp.authorizationUrl)!}><ExternalLink className="h-4 w-4" />Continue to payment</Button>}
                <Button variant="secondary" onClick={() => { setTopUp(null); wallet.reload(); }}>Done</Button>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { setTopUp(await rider.topUp(Number(value))); } catch (err) { toast((err as Error).message); } finally { setBusy(false); } }}>
                <Field label={`Amount (${market === "US" ? "USD" : "NGN"})`} hint={`At least ${money(min, market)}. Paid by bank transfer.`}><input inputMode="decimal" required value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} className={inputClass} /></Field>
                <Button type="submit" busy={busy} disabled={!(Number(value) >= min)}>Continue</Button>
              </form>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

// ——— Safety (trusted contacts) ———

export function SafetyScreen() {
  const { market } = useRider();
  const toast = useToast();
  const contacts = useLoad(() => rider.contacts(), []);
  const center = useLoad(() => rider.safetyCenter().catch(() => null), []);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const max = center.data?.maxContacts ?? 5;
  const list = contacts.data ?? [];
  return (
    <>
      <PageHeader title="Safety" description={`Emergency contacts are alerted if you use SOS during a trip. For immediate danger, call ${center.data?.emergencyNumber ?? (market === "US" ? "911" : "112")}.`} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <Panel title={`Emergency contacts (${list.length}/${max})`}>
          {contacts.loading ? <Loading /> : contacts.error ? <ErrorNote error={contacts.error} onRetry={contacts.reload} /> : list.length === 0 ? <Empty title="No emergency contacts yet" text="Add someone you trust." /> : (
            <ul className="divide-y divide-slate-100">
              {list.map((c) => (
                <li key={c.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                  <div className="flex-1"><p className="font-semibold">{c.name}</p><p className="text-sm text-muted">{c.phone}</p></div>
                  <Badge>{c.status === "verified" || c.verifiedAt ? "Verified" : "Waiting for code"}</Badge>
                  {!(c.status === "verified" || c.verifiedAt) && (
                    <div className="flex items-center gap-2">
                      <input aria-label={`Code for ${c.name}`} inputMode="numeric" placeholder="Code" value={codes[c.id] ?? ""} onChange={(e) => setCodes({ ...codes, [c.id]: e.target.value.replace(/\D/g, "").slice(0, 6) })} className={`${inputClass} w-24`} />
                      <Button small onClick={async () => { try { await rider.verifyContact(c.id, codes[c.id] ?? ""); toast("Contact verified"); contacts.reload(); } catch (e) { toast((e as Error).message); } }}>Verify</Button>
                      <Button small variant="ghost" onClick={async () => { try { await rider.resendContact(c.id); toast("Code sent again"); } catch (e) { toast((e as Error).message); } }}>Resend</Button>
                    </div>
                  )}
                  <button type="button" aria-label={`Remove ${c.name}`} onClick={async () => { if (!window.confirm(`Remove ${c.name}?`)) return; try { await rider.removeContact(c.id); contacts.reload(); } catch (e) { toast((e as Error).message); } }} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Add a contact">
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await rider.addContact(name.trim(), normalisePhone(phone, market)); toast("We've texted them a code to confirm"); setName(""); setPhone(""); contacts.reload(); } catch (err) { toast((err as Error).message); } finally { setBusy(false); } }}>
            <Field label="Name"><input required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></Field>
            <Field label="Phone"><input required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} /></Field>
            <Button type="submit" busy={busy} disabled={list.length >= max}>Add contact</Button>
            <p className="text-xs text-muted">They confirm with a code we text them. They&apos;re only contacted if you use SOS.</p>
          </form>
        </Panel>
      </div>
    </>
  );
}

// ——— Help ———

export function HelpScreen() {
  const { market } = useRider();
  const issues = useLoad(() => rider.issues(), []);
  const contact = useLoad(() => rider.supportContact().catch(() => null), []);
  return (
    <>
      <PageHeader title="Help" description="For a problem with a trip, open it in Activity and use Report a problem so the details come with it." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <Panel title="My reports">
          {issues.loading ? <Loading /> : issues.error ? <ErrorNote error={issues.error} onRetry={issues.reload} /> : (
            <Table head={["Reference", "Topic", "Status", "Opened"]} empty={<Empty title="No reports" />}>
              {(issues.data ?? []).map((i) => <tr key={i.id}><td className="px-5 py-3 font-semibold">{i.reference ?? i.id.slice(0, 8)}</td><td className="px-5 py-3">{i.title ?? label(i.category)}</td><td className="px-5 py-3">{i.status ? <Badge>{label(i.status)}</Badge> : "—"}</td><td className="px-5 py-3 text-muted">{dateTime(i.createdAt, market)}</td></tr>)}
            </Table>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel title="Contact us">
            <p className="text-sm text-muted">Available {contact.data?.hours ?? supportFacts.hours}.</p>
            <a href={`mailto:${contact.data?.email ?? supportFacts.email}`} className="mt-2 block text-sm font-semibold text-brand-700 hover:underline">{contact.data?.email ?? supportFacts.email}</a>
            {contact.data?.chatAvailable && <p className="mt-2 text-xs text-muted">Live chat is available in the Sanga Ride app.</p>}
          </Panel>
          <Panel title="Help articles"><Button small variant="secondary" href="/help">Visit the Help Center</Button></Panel>
        </div>
      </div>
    </>
  );
}

// ——— Account (profile, verification, saved places) ———

export function AccountScreen() {
  const { me, refresh, signOut } = useRider();
  const toast = useToast();
  const places = useLoad(() => rider.places(), []);
  const favs = useLoad(() => favorites.list().catch(() => []), []);
  const [first, setFirst] = useState(me?.firstName ?? "");
  const [last, setLast] = useState(me?.lastName ?? "");
  const [email, setEmail] = useState(me?.email ?? "");
  const [busy, setBusy] = useState(false);
  return (
    <>
      <PageHeader title="Account" actions={<Button variant="secondary" onClick={() => void signOut()}>Sign out</Button>} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Profile">
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await rider.updateMe({ firstName: first.trim(), lastName: last.trim(), email: email.trim() || undefined }); toast("Profile saved"); await refresh(); } catch (err) { toast((err as Error).message); } finally { setBusy(false); } }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name"><input required value={first} onChange={(e) => setFirst(e.target.value)} className={inputClass} /></Field>
              <Field label="Last name"><input required value={last} onChange={(e) => setLast(e.target.value)} className={inputClass} /></Field>
            </div>
            <Field label="Email" hint="For receipts and account messages."><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} /></Field>
            <Field label="Phone" hint="Change your number in the Sanga Ride app."><input disabled value={me?.phone ?? ""} className={inputClass} /></Field>
            <Button type="submit" busy={busy}>Save</Button>
          </form>
        </Panel>
        <div className="space-y-6">
          <Panel title="Verification">
            <p className="text-sm">{me?.verification?.isVerified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Not verified</Badge>}</p>
            <p className="mt-2 text-sm text-muted">Identity checks (selfie and ID) are done in the Sanga Ride app, where your phone&apos;s camera is available.</p>
          </Panel>
          <Panel title="Saved places">
            {places.loading ? <Loading /> : (places.data ?? []).length === 0 ? <p className="text-sm text-muted">Places you save in the app appear here and when you book.</p> : (
              <ul className="divide-y divide-slate-100">
                {(places.data ?? []).map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1"><p className="font-semibold">{p.name}</p><p className="truncate text-xs text-muted">{p.address}</p></div>
                    <button type="button" aria-label={`Remove ${p.name}`} onClick={async () => { try { await rider.deletePlace(p.id); places.reload(); } catch (e) { toast((e as Error).message); } }} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Favourite drivers">
            {favs.loading ? <Loading /> : (favs.data ?? []).length === 0 ? <p className="text-sm text-muted">After a trip, add a driver you liked. You can then ask for them first when you book.</p> : (
              <ul className="divide-y divide-slate-100">
                {(favs.data ?? []).map((f) => {
                  const fid = f.driverId ?? f.id ?? "";
                  return (
                    <li key={fid} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1"><p className="font-semibold">{f.displayName ?? f.firstName ?? "Driver"}</p>{f.vehicle?.plateNumber && <p className="text-xs text-muted">{f.vehicle.plateNumber}</p>}</div>
                      <button type="button" aria-label={`Remove ${f.displayName ?? "driver"}`} onClick={async () => { try { await favorites.remove(fid); favs.reload(); } catch (e) { toast((e as Error).message); } }} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
          <p className="text-xs text-muted">To close your account, contact <a href={`mailto:${companyEmail}`} className="font-semibold text-brand-700 hover:underline">{companyEmail}</a> or use the Sanga Ride app.</p>
        </div>
      </div>
    </>
  );
}

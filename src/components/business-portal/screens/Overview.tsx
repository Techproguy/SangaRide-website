"use client";

import { activeMembers, canManage, groups, pendingInvites } from "@/lib/business-portal/api";
import { dateTime, label, money } from "@/lib/business-portal/format";
import { useBusiness, usePortal } from "../PortalProvider";
import { Badge, Button, Empty, ErrorNote, Loading, PageHeader, Panel, Stat, Table, portalHref, useLoad } from "../ui";

export function Overview() {
  const business = useBusiness();
  const { market, me } = usePortal();
  const admin = canManage(business);
  const rides = useLoad(() => groups.rides(business.id, { page: 1, limit: 8 }), [business.id]);
  const approvals = useLoad(() => (admin ? groups.approvals(business.id) : Promise.resolve({ approvals: [] })), [business.id, admin]);
  const wallet = useLoad(() => (admin || business.me.permissions.useWallet ? groups.wallet(business.id) : Promise.resolve(null)), [business.id]);

  const waiting = (approvals.data?.approvals ?? []).filter((a) => a.status === "pending" || !a.status);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const monthRides = (rides.data?.rides ?? []).filter((r) => new Date(r.createdAt).getTime() >= monthStart && r.status === "completed");
  const balance = wallet.data?.balance ?? business.wallet.balance;

  return (
    <>
      <PageHeader
        title={`Welcome, ${me?.firstName ?? ""}`}
        description={admin ? "What needs your attention in your business today." : "Your business rides at a glance."}
        actions={<Button href={portalHref("rides/book")}>Book a ride</Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {admin && <Stat label="Approvals waiting" value={approvals.loading ? "…" : waiting.length} tone={waiting.length ? "warn" : "default"} hint={waiting.length ? "Rides over a member's limit" : "Nothing to review"} />}
        {wallet.data !== null && <Stat label="Company wallet" value={money(balance, market, wallet.data?.currency)} tone={balance <= 0 ? "warn" : "default"} hint={balance <= 0 ? "Top up so rides can be charged to the business" : "Available for business rides"} />}
        {admin && <Stat label="People" value={activeMembers(business).length} hint={pendingInvites(business).length ? `${pendingInvites(business).length} invitation(s) pending` : "Active members"} />}
        <Stat label="Completed rides" value={rides.loading ? "…" : monthRides.length} hint="This month, from the latest rides" />
      </div>

      {admin && waiting.length > 0 && (
        <Panel title="Waiting for your approval" className="mt-6" action={<Button small variant="secondary" href={portalHref("approvals")}>Review</Button>}>
          <p className="text-sm text-muted">{waiting.length} ride request{waiting.length > 1 ? "s are" : " is"} over a member&apos;s monthly limit. The member is waiting in the app.</p>
        </Panel>
      )}

      <Panel title="Recent rides" className="mt-6" action={<Button small variant="secondary" href={portalHref("rides")}>All rides</Button>}>
        {rides.loading ? <Loading /> : rides.error ? <ErrorNote error={rides.error} onRetry={rides.reload} /> : (
          <Table
            head={["Ride", "Member", "Route", "Fare", "Status", "Date"]}
            empty={<Empty title="No rides yet" text="Rides your people book on the business show up here." action={<Button href={portalHref("rides/book")}>Book a ride</Button>} />}
          >
            {(rides.data?.rides ?? []).map((r) => (
              <tr key={r.id} className="hover:bg-surface">
                <td className="px-5 py-3 font-semibold"><a href={portalHref("rides", { ride: r.id })} className="text-brand-700 hover:underline">{r.ref}</a></td>
                <td className="px-5 py-3">{r.memberName ?? r.member?.name ?? "—"}</td>
                <td className="max-w-[16rem] truncate px-5 py-3 text-muted">{r.dropoffAddress ?? r.pickupAddress ?? "—"}</td>
                <td className="px-5 py-3">{money(r.fare, market)}</td>
                <td className="px-5 py-3"><Badge>{label(r.status)}</Badge></td>
                <td className="px-5 py-3 whitespace-nowrap text-muted">{dateTime(r.createdAt, market)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}

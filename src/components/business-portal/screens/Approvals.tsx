"use client";

import { useState } from "react";
import { can, groups, type Approval } from "@/lib/business-portal/api";
import { dateTime, label, money } from "@/lib/business-portal/format";
import { useBusiness, usePortal } from "../PortalProvider";
import { Badge, Button, Empty, ErrorNote, Loading, PageHeader, Panel, useLoad, useToast } from "../ui";

export function Approvals() {
  const business = useBusiness();
  const { market } = usePortal();
  const toast = useToast();
  const list = useLoad(() => groups.approvals(business.id), [business.id]);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!can(business, "approvals")) return <Empty title="Only admins and approvers can review approvals" />;

  async function answer(a: Approval, approve: boolean) {
    setBusyId(a.id);
    try {
      await (approve ? groups.approve(business.id, a.id) : groups.decline(business.id, a.id));
      toast(approve ? "Ride approved. The member's booking continues." : "Ride declined. The member has been told.");
      list.reload();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const items = list.data?.approvals ?? [];
  const pending = items.filter((a) => !a.status || a.status === "pending");
  const done = items.filter((a) => a.status && a.status !== "pending");

  return (
    <>
      <PageHeader title="Approvals" description="Rides that go over a member's monthly limit wait here when their limit is set to ask for approval. The first admin to answer decides; the member sees the answer in the app." actions={<Button variant="secondary" onClick={list.reload}>Refresh</Button>} />
      {list.loading ? <Loading /> : list.error ? <ErrorNote error={list.error} onRetry={list.reload} /> : (
        <div className="space-y-6">
          <Panel title={`Waiting (${pending.length})`}>
            {pending.length === 0 ? <Empty title="Nothing to review" text="You're all caught up." /> : (
              <ul className="divide-y divide-slate-100">
                {pending.map((a) => (
                  <li key={a.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{a.memberName ?? a.member?.name ?? "A member"} · {money(a.amount ?? a.fare, market)}</p>
                      <p className="mt-0.5 truncate text-sm text-muted">{[a.pickupAddress, a.dropoffAddress].filter(Boolean).join(" → ") || a.purpose || a.reason || "Over their monthly limit"}</p>
                      <p className="mt-0.5 text-xs text-muted">{dateTime(a.requestedAt ?? a.createdAt, market)}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="danger" small busy={busyId === a.id} onClick={() => void answer(a, false)}>Decline</Button>
                      <Button small busy={busyId === a.id} onClick={() => void answer(a, true)}>Approve</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {done.length > 0 && (
            <Panel title="Answered">
              <ul className="divide-y divide-slate-100">
                {done.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 py-3 text-sm">
                    <span className="flex-1">{a.memberName ?? a.member?.name ?? "A member"} · {money(a.amount ?? a.fare, market)}</span>
                    <Badge>{label(a.status)}</Badge>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}
    </>
  );
}

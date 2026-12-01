"use client";

import { AlertTriangle } from "lucide-react";
import { Button, Empty, ErrorNote, Loading, PageHeader, Panel, Stat, useLoad } from "@/components/app-ui/ui";
import { money } from "@/lib/business-portal/format";
import { approved, fleetCan, fleets, type Alert } from "@/lib/fleet-live/api";
import { fleetHref } from "@/lib/fleet-live/routes";
import { useFleet, useFleetPortal } from "../FleetProvider";

export function alertLink(a: Alert) {
  const kind = a.target?.kind ?? (a.vehicleId ? "vehicle" : a.driverId ? "driver" : null);
  const id = a.target?.id ?? a.vehicleId ?? a.driverId;
  if (kind === "vehicle" && id) return fleetHref("vehicles", { id });
  if (kind === "driver" && id) return fleetHref("drivers", { id });
  return null;
}

export function Overview() {
  const fleet = useFleet();
  const { market, me } = useFleetPortal();
  const ov = useLoad(() => fleets.overview(fleet.id), [fleet.id]);
  const alerts = useLoad(() => fleets.alerts(fleet.id), [fleet.id]);
  const money_ = fleetCan(fleet.role, "money");
  return (
    <>
      <PageHeader title={`Welcome, ${me?.firstName ?? ""}`} description={`${fleet.name} · ${fleet.settlementMode === "fleet_managed" ? "Fleet-managed settlement" : "Sanga-managed settlement"}`}
        actions={approved(fleet) && fleetCan(fleet.role, "manage") ? <><Button variant="secondary" href={fleetHref("vehicles")}>Add vehicle</Button><Button href={fleetHref("drivers")}>Invite driver</Button></> : undefined} />
      {ov.loading ? <Loading /> : ov.error ? <ErrorNote error={ov.error} onRetry={ov.reload} /> : ov.data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Active drivers" value={ov.data.activeDrivers} />
          <Stat label="Online now" value={ov.data.onlineNow} />
          <Stat label="Trips today" value={ov.data.tripsToday} />
          {money_ ? <Stat label="Earnings today" value={money(ov.data.earningsToday ?? 0, market)} hint="After Sanga's commission" /> : <Stat label="Alerts" value={ov.data.alerts} tone={ov.data.alerts ? "warn" : "default"} />}
        </div>
      )}
      <Panel title="Needs attention" className="mt-6">
        {alerts.loading ? <Loading /> : alerts.error ? <ErrorNote error={alerts.error} onRetry={alerts.reload} /> : (alerts.data ?? []).length === 0 ? (
          <Empty title="Nothing needs attention" text="Expiring documents and ended driver relationships show up here." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {(alerts.data ?? []).map((a, i) => {
              const href = alertLink(a);
              return (
                <li key={a.id ?? i} className="flex items-center gap-3 py-3">
                  <AlertTriangle className={`h-4 w-4 shrink-0 ${a.severity === "critical" || /expired/.test(a.type) ? "text-red-600" : "text-amber-600"}`} />
                  <span className="flex-1 text-sm">{a.message ?? a.title ?? a.type.replace(/_/g, " ")}</span>
                  {href && <Button small variant="secondary" href={href}>Open</Button>}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}

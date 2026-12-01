"use client";

import { useLoad } from "@/components/app-ui/ui";
import { fleets, type FleetDriver, type Vehicle } from "@/lib/fleet-live/api";

/** Drivers and vehicles of a fleet, for showing names and plates where the API returns ids. */
export function useRoster(fleetId: string) {
  const drivers = useLoad(() => fleets.drivers(fleetId).catch(() => [] as FleetDriver[]), [fleetId]);
  const vehicles = useLoad(() => fleets.vehicles(fleetId).catch(() => [] as Vehicle[]), [fleetId]);
  const driverById = new Map((drivers.data ?? []).map((d) => [d.driverId, d]));
  const vehicleById = new Map((vehicles.data ?? []).map((v) => [v.id, v]));
  return {
    drivers: drivers.data ?? [],
    vehicles: vehicles.data ?? [],
    driverName: (id?: string | null) => (id ? (driverById.get(id)?.name ?? driverById.get(id)?.phone ?? "Driver") : "—"),
    plate: (id?: string | null) => (id ? (vehicleById.get(id)?.plateNumber ?? "Vehicle") : "—"),
    reload: () => { drivers.reload(); vehicles.reload(); },
  };
}

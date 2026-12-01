import { notFound } from "next/navigation";
import { FleetPortal } from "@/components/fleet-live/FleetPortal";
import { fleetPaths, isFleetPath } from "@/lib/fleet-live/routes";

export function generateStaticParams() {
  return fleetPaths.map((p) => ({ path: p ? p.split("/") : [] }));
}

export default async function FleetPortalPage({ params }: { params: Promise<{ path?: string[] }> }) {
  const path = (await params).path?.join("/") ?? "";
  if (!isFleetPath(path)) notFound();
  return <FleetPortal path={path} />;
}

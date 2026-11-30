import { notFound } from "next/navigation";
import { BusinessPortal } from "@/components/business-portal/BusinessPortal";
import { businessPortalPaths, isBusinessPortalPath } from "@/lib/business-portal/routes";

export function generateStaticParams() {
  return businessPortalPaths.map((p) => ({ path: p ? p.split("/") : [] }));
}

export default async function BusinessPortalPage({ params }: { params: Promise<{ path?: string[] }> }) {
  const path = (await params).path?.join("/") ?? "";
  if (!isBusinessPortalPath(path)) notFound();
  return <BusinessPortal path={path} />;
}

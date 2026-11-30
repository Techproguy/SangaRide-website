import { notFound } from "next/navigation";
import { RiderWeb } from "@/components/rider-web/RiderWeb";
import { isRiderPath, riderPaths } from "@/lib/rider-web/routes";

export function generateStaticParams() {
  return riderPaths.map((p) => ({ path: p ? p.split("/") : [] }));
}

export default async function RiderWebPage({ params }: { params: Promise<{ path?: string[] }> }) {
  const path = (await params).path?.join("/") ?? "";
  if (!isRiderPath(path)) notFound();
  return <RiderWeb path={path} />;
}

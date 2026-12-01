import { redirect } from "next/navigation";

// Older links to the fleet application land on the fleet portal, where partners apply.
export default function FleetApplyPage() {
  redirect("/fleet/portal");
}

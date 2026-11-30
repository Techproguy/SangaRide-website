import { redirect } from "next/navigation";

// Older links to the fleet application land on the partnerships contact page.
export default function FleetApplyPage() {
  redirect("/fleet/contact");
}

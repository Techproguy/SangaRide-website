import type { Metadata } from "next";
import { NotOpenYet } from "@/components/NotOpenYet";
import { companyEmail } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Become a Fleet Partner",
  description: "Talk to the Sanga Ride fleet partnerships team.",
};

// Enquiries go to a monitored mailbox until an enquiry form with a CRM behind it exists.
export default function FleetContactPage() {
  return (
    <NotOpenYet
      title="Become a fleet partner."
      primary={{ label: `Email ${companyEmail}`, href: `mailto:${companyEmail}?subject=${encodeURIComponent("Fleet partnership enquiry")}` }}
      back={{ label: "Back to Fleet", href: "/fleet" }}
    >
      Ready to apply? Sign in to the fleet portal and apply there. Questions first? Tell us how many vehicles and drivers you manage and which city you operate in.
    </NotOpenYet>
  );
}

import type { Metadata } from "next";
import { NotOpenYet } from "@/components/NotOpenYet";
import { companyEmail } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Talk to Sales",
  description: "Talk to the Sanga for Business team.",
};

// Enquiries go to a monitored mailbox until an enquiry form with a CRM behind it exists.
export default function BusinessContactPage() {
  return (
    <NotOpenYet
      title="Talk to our business team."
      primary={{ label: `Email ${companyEmail}`, href: `mailto:${companyEmail}?subject=${encodeURIComponent("Sanga for Business enquiry")}` }}
      back={{ label: "Back to Business", href: "/business" }}
    >
      Tell us about your organisation, where your people travel and roughly how many rides you expect each month. Already set up? Sign in to Sanga for Business.
    </NotOpenYet>
  );
}

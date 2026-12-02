import { Headset, Mail, MessageCircle, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { CardGrid } from "@/components/ContentPage";
import { HelpTextPage } from "@/components/help/HelpPages";
import { support } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Contact support",
  description: "Reach Sanga Ride support by chat or report in the app, or by email. Available 24/7.",
};

export default function HelpContactPage() {
  return (
    <HelpTextPage crumb="Contact support" title="Contact support" intro={`Our team is available ${support.hours}. Contacting us from the app is quickest, because your trip details come with your message.`}>
      <CardGrid
        columns={4}
        items={[
          { icon: MessageCircle, title: "In the app", text: "Open Support to chat with our team or send a report." },
          { icon: Headset, title: "About a trip", text: "Open the trip and tap Report an issue, or Review fare or fees for a charge, so we can see exactly what happened." },
          { icon: Mail, title: "Email", text: <a href={`mailto:${support.email}`} className="font-semibold text-brand-700 hover:underline">{support.email}</a> },
          { icon: ShieldAlert, title: "Emergencies", text: "For immediate danger, call 112 in Nigeria or 911 in the United States, or use SOS in the app." },
        ]}
      />
    </HelpTextPage>
  );
}

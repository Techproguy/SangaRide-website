import { Briefcase, CarFront, LifeBuoy, Mail, ShieldAlert, Truck } from "lucide-react";
import type { Metadata } from "next";
import { CardGrid, Section, TextHero } from "@/components/ContentPage";
import { support } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach Sanga Ride: help with a trip or delivery, driver support, business and fleet enquiries.",
};

export default function ContactPage() {
  return (
    <main>
      <TextHero
        eyebrow="Contact"
        title="Get in touch with Sanga Ride."
        intro="The fastest way to get help with a trip or delivery is from the app, where your trip details travel with your message."
      />
      <Section title="Who to contact." intro={`Our support team is available ${support.hours}.`}>
        <CardGrid
          items={[
            { icon: LifeBuoy, title: "Help with a trip or delivery", text: "Open the trip in the app and tap Report an issue, or visit the Help Center.", href: "/help" },
            { icon: CarFront, title: "Drivers", text: "Use Support in the driver app for trips, earnings, withdrawals and verification.", href: "/help/drivers" },
            { icon: Mail, title: "Email support", text: <a href={`mailto:${support.email}`} className="font-semibold text-brand-700 hover:underline">{support.email}</a> },
            { icon: Briefcase, title: "Businesses", text: "Tell us how your team travels and we'll talk you through Sanga for Business.", href: "/business" },
            { icon: Truck, title: "Fleet partners", text: "Own vehicles and work with drivers? Start from the Fleet page.", href: "/fleet" },
            { icon: ShieldAlert, title: "Emergencies", text: "For immediate danger, call 112 in Nigeria or 911 in the United States, or use SOS in the app." },
          ]}
        />
      </Section>
    </main>
  );
}

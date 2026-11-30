import type { Metadata } from "next";
import { HelpTextPage } from "@/components/help/HelpPages";

export const metadata: Metadata = {
  title: "Track a report",
  description: "Follow up on an issue you reported to Sanga Ride, in the app under My reports.",
};

export default function HelpRequestsPage() {
  return (
    <HelpTextPage crumb="Track a report" title="Track a report" intro="Reports are kept in the app, next to the trip they're about.">
      <article className="prose-sanga">
        <ol>
          <li>Open Support in the Sanga Ride app or the driver app.</li>
          <li>Go to My reports.</li>
          <li>Open a report to see its status, read our replies and add anything we ask for.</li>
        </ol>
        <p>We let you know in the app when a report is updated. Report details are only shown to you.</p>
      </article>
    </HelpTextPage>
  );
}

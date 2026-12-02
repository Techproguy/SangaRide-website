import type { Metadata } from "next";
import Link from "next/link";
import { TextHero } from "@/components/ContentPage";
import { support } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "How Sanga Ride approaches accessibility on this website and in our rides, and how to tell us about a barrier.",
};

export default function AccessibilityPage() {
  return (
    <main>
      <TextHero eyebrow="Accessibility" title="Accessibility at Sanga Ride." meta="Last updated 30 November 2026" />
      <div className="container-page pb-20">
        <article className="prose-sanga">
          <p>
            We want everyone to be able to use Sanga Ride, on this website, in our apps and on the road. This statement
            explains what we do today, where we know we fall short, and how to tell us about a barrier.
          </p>

          <h2>This website</h2>
          <p>We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. In practice that means:</p>
          <ul>
            <li>every page and control can be used with a keyboard, with a visible focus outline;</li>
            <li>pages are built with headings, landmarks and labels that screen readers can follow;</li>
            <li>text and controls meet colour-contrast guidance, and pages work when zoomed to 200%;</li>
            <li>animation is reduced when your device asks for reduced motion;</li>
            <li>layouts adapt to phones, tablets and desktops, with touch targets of at least 44 by 44 pixels.</li>
          </ul>
          <p>
            This website has not yet been audited by an independent accessibility specialist. We test with keyboards,
            screen readers and different screen sizes as we build, and we fix issues as we find them.
          </p>

          <h2>Known limitations</h2>
          <ul>
            <li>Some illustrations of app screens are pictures of the interface, not working screens.</li>
            <li>The fleet portal preview is a demonstration and has not been tested to the same standard as the main pages.</li>
          </ul>

          <h2>Rides</h2>
          <p>
            <Link href="/ride?service=assist">Sanga Assist</Link> is for older passengers and anyone who needs a little
            extra help getting in, out and on their way. Drivers are trained and approved by Sanga, and vehicles are checked
            for easy entry and room to store a folding wheelchair or walking aid. When you book, you can tell your driver what
            help you need. Assist is not medical transport: drivers don&apos;t lift passengers or give medical care, and
            trips where you stay seated in your wheelchair aren&apos;t offered yet. Assist is available only where Sanga has
            switched it on, and the app shows what you can book where you are.
          </p>

          <h2>Tell us about a barrier</h2>
          <p>
            If something on this website or in our apps is hard to use, email{" "}
            <a href={`mailto:${support.email}?subject=Accessibility`}>{support.email}</a> with the page or screen and what
            happened. We read every message and will reply.
          </p>
        </article>
      </div>
    </main>
  );
}

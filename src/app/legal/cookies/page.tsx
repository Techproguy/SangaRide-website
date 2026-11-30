import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument } from "@/components/LegalDocument";

export const metadata: Metadata = {
  title: "Cookies policy",
  description: "What the Sanga Ride website stores on your device, why, and how to control it.",
};

// Written for what this website does today: no cookies, no analytics or advertising, one preference
// in local storage. If analytics, ads, chat widgets or embeds are ever added, update this page first
// and add a consent choice where the law requires one.
export default function CookiesPage() {
  return (
    <LegalDocument title="Cookies policy" updated="30 November 2026" current="/legal/cookies">
      <p>
        This policy explains what the Sanga Ride website (this site) stores on your device and why. It is provided by
        Sanga Technologies, Inc. (&ldquo;Sanga&rdquo;, &ldquo;we&rdquo;). It covers this website only. How the Sanga Ride
        apps handle your information is set out in our <Link href="/legal/privacy">privacy policy</Link>.
      </p>

      <h2>The short version</h2>
      <ul>
        <li>This site does not set cookies.</li>
        <li>We do not use analytics, advertising or tracking tools on this site, and we do not sell or share your browsing data.</li>
        <li>We remember one preference on your device: the country you choose, so the site shows the right information.</li>
      </ul>

      <h2>What cookies and local storage are</h2>
      <p>
        Cookies are small files a website saves in your browser. Local storage is a similar feature that lets a website
        keep a small amount of information on your device. Both can be used to remember your choices or, on other sites,
        to track you. We use local storage only to remember a choice you make.
      </p>

      <h2>What we store</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Type</th>
            <th scope="col">Purpose</th>
            <th scope="col">How long</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>sanga-ride-market</code></td>
            <td>Local storage (preference)</td>
            <td>Remembers whether you chose Nigeria or the United States, so prices, requirements and guidance match your country.</td>
            <td>Until you clear it or choose another country</td>
          </tr>
        </tbody>
      </table>
      <p>
        This preference is set only when you choose a country, stays on your device and is not sent to us. If your
        browser blocks storage, the site still works and shows Nigeria by default.
      </p>

      <h2>Information our hosting provider handles</h2>
      <p>
        Like any website, this site is delivered by servers that receive technical information such as your IP address,
        browser type and the page requested. Our hosting provider, Vercel, uses it to deliver pages and protect the site
        from abuse, and keeps it only for a short period. This does not involve cookies on your device.
      </p>

      <h2>Other websites</h2>
      <p>
        Links on this site can take you to other services, such as the App Store, Google Play or your email app. Those
        services have their own cookies and policies, which we do not control.
      </p>

      <h2>Your choices</h2>
      <p>
        You can clear the stored preference at any time by clearing this site&apos;s data in your browser settings, or
        block site storage altogether. Because we use no cookies, analytics or advertising, there is nothing to opt out
        of on this site.
      </p>
      <p>
        In Nigeria, the Nigeria Data Protection Act 2023 gives you rights over your personal data, including to access,
        correct and delete it. In the United States, depending on your state, you may have similar rights. To ask about
        your data, contact us using the details below.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If we start using cookies or similar tools for anything else, such as measuring how the site is used, we will
        update this policy first and, where the law requires it, ask for your consent before setting them.
      </p>

      <h2>Contact</h2>
      <p>
        Sanga Technologies, Inc. &mdash; <a href="mailto:info@sangatechnologies.com">info@sangatechnologies.com</a>
      </p>
    </LegalDocument>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument } from "@/components/LegalDocument";

export const metadata: Metadata = {
  title: "Cookies policy",
  description: "What the Sanga Ride website stores on your device, why, and how to control it.",
};

// Written for what this website does today: no analytics or advertising, one preference in local
// storage (plus the selected business in Sanga for Business), and two essential session cookies set only when someone signs in on the website. If analytics, ads, chat widgets or embeds are ever added, update this page first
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
        <li>The public pages of this site do not set cookies. If you sign in on the website (to book rides or to Sanga for Business), we set two essential cookies to keep you signed in.</li>
        <li>We do not use analytics, advertising or tracking tools on this site, and we do not sell or share your browsing data.</li>
        <li>We remember your country choice on your device so the site shows the right information, and, in Sanga for Business, which business you last opened.</li>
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
          <tr>
            <td><code>sanga-business-selected</code></td>
            <td>Local storage (preference)</td>
            <td>Remembers which business you last opened in Sanga for Business, if you belong to more than one.</td>
            <td>Until you sign out or clear it</td>
          </tr>
        </tbody>
      </table>
      <h3>When you sign in on the website</h3>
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
            <td><code>sr_at</code></td>
            <td>Cookie (strictly necessary)</td>
            <td>Keeps you signed in. It can&apos;t be read by scripts on the page and is only sent to this site&apos;s own server routes.</td>
            <td>Up to the length of your session (minutes)</td>
          </tr>
          <tr>
            <td><code>sr_rt</code></td>
            <td>Cookie (strictly necessary)</td>
            <td>Renews your session so you don&apos;t have to sign in again every few minutes. Removed when you sign out.</td>
            <td>Up to 30 days, or until you sign out</td>
          </tr>
        </tbody>
      </table>
      <p>
        These cookies are needed for the service you asked for, so they don&apos;t need consent. They are never used for
        analytics or advertising.
      </p>
      <p>
        The country preference is set only when you choose a country, stays on your device and is not sent to us. If your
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
        block site storage altogether. Blocking cookies stops you signing in on the website but doesn&apos;t affect
        the rest of the site. Because we use no analytics or advertising, there is nothing to opt out of.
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

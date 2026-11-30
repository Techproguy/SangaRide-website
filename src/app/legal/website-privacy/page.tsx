import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument } from "@/components/LegalDocument";
import { companyEmail, support } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Website and Sanga for Business privacy notice",
  description: "How the Sanga Ride website, web booking and Sanga for Business handle your information.",
};

// Supplements the app privacy policy (synced from the API) for what only the website does. Written
// for the website's actual behaviour; have it reviewed by legal before launch.
export default function WebsitePrivacyPage() {
  return (
    <LegalDocument title="Website and Sanga for Business privacy notice" updated="30 November 2026" current="/legal/website-privacy">
      <p>
        This notice explains how Sanga Technologies, Inc. (&ldquo;Sanga&rdquo;, &ldquo;we&rdquo;) handles information when
        you use the Sanga Ride website, including signing in on the web and Sanga for Business. It adds to our{" "}
        <Link href="/legal/privacy">privacy policy</Link>, which covers your Sanga Ride account and the apps and applies
        here too. Where they differ for something only the website does, this notice applies.
      </p>

      <h2>Browsing the website</h2>
      <p>
        You can read the public pages without an account. We don&apos;t use analytics, advertising or tracking tools. We
        remember your country choice on your device, and our hosting provider handles standard technical information
        (such as your IP address and browser) to deliver pages and protect the site. Details are in the{" "}
        <Link href="/legal/cookies">cookies policy</Link>.
      </p>

      <h2>Signing in on the website</h2>
      <p>
        Signing in uses the same Sanga Ride account as the apps: your phone number and a one-time code sent by SMS. We
        send your phone number to our platform to send the code, and keep you signed in with two essential cookies. To
        protect against misuse, we limit how often codes can be requested and pass your IP address to our platform for
        that purpose.
      </p>

      <h2>Sanga for Business</h2>
      <p>When your organisation uses Sanga for Business, we process:</p>
      <ul>
        <li><strong>About the organisation:</strong> its name and, if given, registration number and address.</li>
        <li><strong>About its members:</strong> names, phone numbers, roles, job titles, permissions and spending limits, and invitations sent to phone numbers.</li>
        <li><strong>About business rides:</strong> who booked, pickup and drop-off addresses, times, fare, payment method, status and the trip purpose entered.</li>
        <li><strong>About money:</strong> the company wallet balance, top-ups and charges.</li>
      </ul>
      <p>
        <strong>What your organisation can see.</strong> Admins of a business can see its members&apos; business rides
        (including addresses, fares and purposes), spending against limits and the company wallet. They can&apos;t see
        rides you book for yourself outside the business. When you join a business, its admins can see your name and
        phone number.
      </p>
      <p>
        <strong>Roles.</strong> For business rides and membership, the organisation decides who can book and how much
        they can spend; we provide the service and process the information to run it, keep it safe and meet our legal
        duties.
      </p>

      <h2>Address search</h2>
      <p>
        When you search for an address while booking, the text you type and your country are sent from our servers to
        Google&apos;s Places service to find matching places. We don&apos;t send your name or phone number with the search.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Ride, payment and account records are kept as described in the privacy policy, including as long as needed for
        payments, safety and legal requirements. When someone leaves a business, the business keeps its record of the
        rides that person took on its account.
      </p>

      <h2>Your rights</h2>
      <p>
        In Nigeria, the Nigeria Data Protection Act 2023 gives you rights to access, correct and delete your personal
        data and to object to some uses. In the United States, depending on your state, you may have similar rights. If
        your request is about a business account, we may involve the organisation&apos;s admins. To make a request,
        email <a href={`mailto:${companyEmail}`}>{companyEmail}</a>.
      </p>

      <h2>Contact</h2>
      <p>
        Sanga Technologies, Inc. &mdash; <a href={`mailto:${companyEmail}`}>{companyEmail}</a>. For help with a trip,
        contact <a href={`mailto:${support.email}`}>{support.email}</a>.
      </p>
    </LegalDocument>
  );
}

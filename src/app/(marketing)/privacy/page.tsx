import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal-page";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Estate Studio collects, uses, stores and deletes customer information and property photography.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const who = site.legal.entityName ?? "Estate Studio";
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This policy explains what information {who} (&ldquo;we&rdquo;) collects when you use this website and our
        property film service, why we collect it, and the choices you have.
      </p>

      <h2>Information we collect</h2>
      <h3>Account information</h3>
      <p>Your name, email address, and — if you provide them — phone number and branding details.</p>
      <h3>Project information</h3>
      <p>
        Property details you choose to share (which may include an address, listing price and features), production
        instructions, creative preferences, revision requests and messages.
      </p>
      <h3>Photographs and files</h3>
      <p>
        Property photographs, logos and other files you upload, and the films we produce from them. Photographs may show
        the interior of a home; please avoid submitting images that show people, personal documents or other sensitive
        items.
      </p>
      <h3>Technical information</h3>
      <p>
        Basic server logs needed to operate and secure the service. We do not currently use advertising trackers or
        third-party analytics. If privacy-respecting analytics are introduced, this policy will be updated first.
      </p>

      <h2>How we use information</h2>
      <ul>
        <li>To produce, review and deliver your films and handle revisions.</li>
        <li>To communicate with you about your orders and account.</li>
        <li>To maintain records of production decisions, including where AI-assisted motion was used.</li>
        <li>To secure the service and meet legal obligations.</li>
      </ul>
      <p>We do not sell your personal information.</p>

      <h2>AI-assisted processing and service providers</h2>
      <p>
        Producing a film may involve processing your photographs with AI-assisted video generation tools operated by
        third parties. We only use providers whose commercial terms and data-handling practices we have reviewed, and we
        only send the images needed for your project. Other providers that may process your data include our hosting,
        database and file storage provider, and — once enabled — our payment processor, which handles card details
        directly; we never see or store full card numbers.
      </p>
      <p className="font-medium text-ink">[Owner to list each provider and link their privacy terms before launch.]</p>

      <h2>Storage and security</h2>
      <p>
        Photographs and films are stored in private storage. Access is granted only to you and authorised studio staff,
        through short-lived links. Internal production notes are not shared outside the studio.
      </p>

      <h2>Retention</h2>
      <p>
        We keep source photographs only as long as needed to produce your film and handle follow-up requests. Our
        working retention policy is:
      </p>
      <ul>
        <li>Uploads attached to orders that are never submitted are deleted after 30 days.</li>
        <li>Source photographs for delivered orders are deleted 180 days after final delivery.</li>
        <li>Finished films remain available in your account until you ask us to delete them or close your account.</li>
        <li>Order records needed for accounting are retained as required by law.</li>
      </ul>
      <p className="font-medium text-ink">[Owner to confirm these periods before launch.]</p>

      <h2>Your choices and rights</h2>
      <p>
        You can update your account details at any time. You can ask us to access, correct or delete your personal
        information, or to delete your photographs and films, by{" "}
        <Link href="/contact">contacting us</Link>. Depending on where you live you may have additional rights under
        local law.
      </p>

      <h2>Portfolio use</h2>
      <p>
        We will only feature your film in our portfolio with your explicit permission, and you can withdraw that
        permission later.
      </p>

      <h2>Changes</h2>
      <p>We will post any changes to this policy on this page and update the review date.</p>
    </LegalPage>
  );
}

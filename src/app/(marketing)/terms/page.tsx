import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal-page";
import { policies } from "@/config/packages";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing Estate Studio's cinematic property film production service.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  const who = site.legal.entityName ?? "Estate Studio";
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms govern your use of the {who} website and our property film production service. By placing an order
        you agree to them.
      </p>

      <h2>1. The service</h2>
      <p>
        We produce cinematic property films from photographs you supply. Films are photo-based: they combine your
        images with camera movement, editing, titles and music. They are not recordings made at the property and are not
        guaranteed to be spatially accurate reconstructions of a building.
      </p>

      <h2>2. Your photographs and permissions</h2>
      <p>
        You confirm that you own, or are authorised to use, every photograph, logo and other material you submit, and
        that you may permit us to use them to produce your film — including processing with AI-assisted tools. You
        retain ownership of your materials. You grant us a limited licence to use them solely to provide the service.
      </p>

      <h2>3. AI-assisted production</h2>
      <p>
        Our production may use AI-assisted motion generation. We review every film for visual consistency and accurate
        representation, but you are responsible for reviewing the finished film before publishing it and for complying
        with any disclosure requirements that apply to you, including those of your brokerage, listing service or
        jurisdiction.
      </p>

      <h2>4. Accurate representation</h2>
      <p>
        We do not knowingly add rooms, enlarge spaces, remove permanent fixtures, alter property boundaries, introduce
        non-existent amenities or fabricate views. If you believe a film misrepresents the property, tell us before
        publication and we will correct it. Virtual staging or alteration services, if ever offered, will be separately
        identified.
      </p>

      <h2>5. Fair housing and advertising</h2>
      <p>
        You must not request content that discriminates against, or improperly targets or excludes, any protected
        group, and you remain responsible for complying with real estate advertising laws and listing service rules.
        We may decline requests that we believe would breach them.
      </p>

      <h2>6. Orders, pricing and payment</h2>
      <p>
        Package contents and prices are shown on the <Link href="/pricing">pricing page</Link> and fixed at the time
        you submit an order. Online payment is not yet enabled; submitting an order is a request for production, and
        we will confirm details and payment terms with you before any charge.
      </p>

      <h2>7. Production, previews and revisions</h2>
      <p>Production estimates begin once suitable photographs and all required project details are received.</p>
      <p>{policies.revisionDefinition}</p>
      <p>{policies.unsuitablePhotos}</p>

      <h2>8. Cancellations and refunds</h2>
      <p>{policies.cancellation}</p>
      <p>{policies.refunds}</p>

      <h2>9. Use of finished films</h2>
      <p>
        Once delivered, you may use the finished film to market the property on listing websites, social media,
        brokerage websites and digital advertising, subject to the music licence terms we provide and the rights you
        hold in the underlying photographs. You may not resell the film as a stock asset or use it to market a
        different property. We may only use your film in our portfolio with your explicit permission.
      </p>

      <h2>10. Delivery and file availability</h2>
      <p>
        Final files are delivered through your account. Please download and keep your own copies; see our{" "}
        <Link href="/privacy">privacy policy</Link> for how long files are retained.
      </p>

      <h2>11. Liability</h2>
      <p className="font-medium text-ink">[Owner and counsel to supply limitation of liability, governing law and dispute resolution terms.]</p>

      <h2>12. Changes</h2>
      <p>We may update these terms. The version in effect when you submit an order applies to that order.</p>
    </LegalPage>
  );
}

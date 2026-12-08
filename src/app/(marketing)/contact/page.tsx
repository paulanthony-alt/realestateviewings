import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/forms/contact-form";
import { PageIntro } from "@/components/site/section";
import { site } from "@/config/site";
import { backendMode } from "@/lib/env";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about a property film, pricing or an existing order? Contact Estate Studio.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const { email, phone, hours, serviceArea } = site.contact;
  const available = backendMode() !== "none";
  return (
    <>
      <PageIntro
        label="Contact"
        title={
          <>
            Tell us about <em>your listing.</em>
          </>
        }
      />
      <section className="frame grid gap-16 pb-28 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="leading-relaxed text-ash">
            For questions about packages, a specific property, or an order already in production. If you&apos;re ready
            to begin, you can{" "}
            <Link href="/order" className="underline underline-offset-4">
              start an order
            </Link>{" "}
            directly — we review every submission before production.
          </p>
          <dl className="mt-10 space-y-6 border-t border-ink/15 pt-8">
            {email ? (
              <div>
                <dt className="label text-ash">Email</dt>
                <dd className="mt-2">
                  <a href={`mailto:${email}`} className="link-line text-[1.1rem]">
                    {email}
                  </a>
                </dd>
              </div>
            ) : null}
            {phone ? (
              <div>
                <dt className="label text-ash">Phone</dt>
                <dd className="mt-2 text-[1.1rem]">{phone}</dd>
              </div>
            ) : null}
            {hours ? (
              <div>
                <dt className="label text-ash">Hours</dt>
                <dd className="mt-2">{hours}</dd>
              </div>
            ) : null}
            {serviceArea ? (
              <div>
                <dt className="label text-ash">Service area</dt>
                <dd className="mt-2">{serviceArea}</dd>
              </div>
            ) : null}
            <div>
              <dt className="label text-ash">Response</dt>
              <dd className="mt-2 text-ash">Every message is read and answered by a person.</dd>
            </div>
          </dl>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <ContactForm available={available} />
        </div>
      </section>
    </>
  );
}

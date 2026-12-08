import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow, PageIntro } from "@/components/site/section";
import { ButtonLink } from "@/components/ui/button";
import { addOns, formatLabels, formatPrice, packages, policies } from "@/config/packages";
import { turnaroundLabel } from "@/config/production";

export const metadata: Metadata = {
  title: "Pricing — Property film packages",
  description:
    "Transparent per-property pricing for cinematic real estate videos: Essential, Signature and Premier films with editing, licensed music and revision rounds included.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  const rows: { label: string; value: (p: (typeof packages)[number]) => string }[] = [
    { label: "Film length", value: (p) => p.durationLabel },
    { label: "Formats", value: (p) => p.formats.map((f) => formatLabels[f]).join(" + ") },
    { label: "Revision rounds", value: (p) => String(p.includedRevisionRounds) },
    { label: "Photographs", value: (p) => `${p.photos.min}–${p.photos.max} (ideally ${p.photos.recommended})` },
    {
      label: "Branding",
      value: (p) => (p.branding === "none" ? "Property title only" : p.branding === "standard" ? "Agent / brokerage" : "Custom typography"),
    },
    { label: "Licensed music", value: () => "Included" },
  ];

  return (
    <>
      <PageIntro
        label="Pricing"
        title={
          <>
            One property, <em>one clear price.</em>
          </>
        }
        lede={
          <p>
            Every package includes production, editing, colour, licensed music and quality review. Prices are per
            property, with no subscription. {turnaroundLabel()} from suitable material.
          </p>
        }
      />

      <section aria-label="Packages" className="frame pb-24">
        <ul className="grid border-t border-ink lg:grid-cols-3">
          {packages.map((p, i) => (
            <li
              key={p.id}
              className={`relative flex flex-col py-10 lg:px-10 ${i > 0 ? "border-t border-ink/15 lg:border-l lg:border-t-0" : "lg:pl-0"} ${i === packages.length - 1 ? "lg:pr-0" : ""} ${p.recommended ? "bg-paper lg:-my-px lg:border-y lg:border-y-ink lg:px-10" : ""}`}
            >
              {p.recommended ? (
                <p className="label absolute right-0 top-10 text-bronze lg:right-10">Studio recommendation</p>
              ) : null}
              <h2 className="font-serif text-[2.2rem] leading-none">{p.name}</h2>
              <p className="mt-3 max-w-xs text-ash">{p.summary}</p>
              <p className="mt-10 flex items-baseline gap-2">
                <span className="font-serif text-[3.75rem] leading-none">{formatPrice(p.priceCents)}</span>
                <span className="text-ash">per property</span>
              </p>
              <ul className="mt-10 flex-1 space-y-3 border-t border-ink/15 pt-6">
                {p.includes.map((item) => (
                  <li key={item} className="flex gap-3 leading-snug">
                    <span aria-hidden="true" className="mt-[0.6em] h-px w-3 shrink-0 bg-bronze" />
                    {item}
                  </li>
                ))}
              </ul>
              <ButtonLink
                href={`/order?package=${p.id}`}
                variant={p.recommended ? "primary" : "secondary"}
                className="mt-10 w-full"
                arrow
              >
                Choose {p.name.replace(" Film", "")}
              </ButtonLink>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[0.88rem] text-ash">
          Prices in USD. Online payment is not yet enabled: submitting an order is a production request, and we confirm
          everything with you before any charge is made.
        </p>
      </section>

      <section aria-labelledby="compare" className="bg-paper py-24">
        <div className="frame">
          <Eyebrow className="text-bronze">Side by side</Eyebrow>
          <h2 id="compare" className="mt-6 font-serif text-title">
            Compare packages
          </h2>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left">
              <caption className="sr-only">Package comparison</caption>
              <thead>
                <tr className="border-b border-ink">
                  <th scope="col" className="label w-1/4 py-4 pr-6 font-medium text-ash">
                    Included
                  </th>
                  {packages.map((p) => (
                    <th key={p.id} scope="col" className="py-4 pr-6 font-serif text-[1.35rem] font-normal">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="border-b border-ink/15">
                    <th scope="row" className="py-4 pr-6 font-normal text-ash">
                      {r.label}
                    </th>
                    {packages.map((p) => (
                      <td key={p.id} className="py-4 pr-6">
                        {r.value(p)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-b border-ink/15">
                  <th scope="row" className="py-4 pr-6 font-normal text-ash">
                    Price
                  </th>
                  {packages.map((p) => (
                    <td key={p.id} className="py-4 pr-6 font-medium">
                      {formatPrice(p.priceCents)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section aria-labelledby="policies" className="frame py-24 md:py-32">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow className="text-bronze">The fine print, plainly</Eyebrow>
            <h2 id="policies" className="mt-6 font-serif text-headline">
              What to expect.
            </h2>
          </div>
          <dl className="lg:col-span-7 lg:col-start-6">
            {[
              { t: "What counts as a revision", d: policies.revisionDefinition },
              { t: "If photographs aren't suitable", d: policies.unsuitablePhotos },
              { t: "Cancellations", d: policies.cancellation },
              { t: "Refunds", d: policies.refunds },
            ].map((item) => (
              <div key={item.t} className="border-t border-ink/15 py-7">
                <dt className="font-serif text-[1.5rem] leading-tight">{item.t}</dt>
                <dd className="mt-3 leading-relaxed text-ash">{item.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="addons" className="border-t border-ink/10 bg-stone py-24">
        <div className="frame grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow className="text-bronze">Additional options</Eyebrow>
            <h2 id="addons" className="mt-6 font-serif text-title">
              Available on request
            </h2>
            <p className="mt-5 leading-relaxed text-ash">
              These options are not yet sold online. Mention them in your order notes or{" "}
              <Link href="/contact" className="underline underline-offset-4">
                contact us
              </Link>{" "}
              and we&apos;ll quote before any work begins.
            </p>
          </div>
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
            {addOns.map((a) => (
              <li key={a.id} className="border-t border-ink/20 py-6">
                <p className="flex items-baseline justify-between gap-4">
                  <span className="font-medium">{a.name}</span>
                  <span className="label text-ash">
                    {a.enabled && a.priceCents != null ? formatPrice(a.priceCents) : "Quoted"}
                  </span>
                </p>
                <p className="mt-2 leading-relaxed text-ash">{a.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/section";
import { faq } from "@/content/faq";

export const metadata: Metadata = {
  title: "Questions — Real estate video production FAQ",
  description:
    "Answers about Estate Studio's photo-based property films: what to provide, pricing, production time, formats, revisions, branding, AI-assisted motion and accuracy.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.flatMap((g) =>
      g.items.map((i) => ({
        "@type": "Question",
        name: i.q,
        acceptedAnswer: { "@type": "Answer", text: i.a.join(" ") },
      })),
    ),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageIntro
        label="Questions"
        title={
          <>
            Straight answers, <em>before you order.</em>
          </>
        }
        lede={
          <p>
            Can&apos;t find what you need?{" "}
            <Link href="/contact" className="underline underline-offset-4">
              Send us a question
            </Link>
            .
          </p>
        }
      />
      <div className="frame grid gap-12 pb-28 lg:grid-cols-12">
        <nav aria-label="Topics" className="lg:col-span-3">
          <ul className="space-y-3 lg:sticky lg:top-28">
            {faq.map((g) => (
              <li key={g.title}>
                <a href={`#${slug(g.title)}`} className="link-line text-ash hover:text-ink">
                  {g.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="lg:col-span-8 lg:col-start-5">
          {faq.map((group) => (
            <section key={group.title} aria-labelledby={slug(group.title)} className="mb-16 scroll-mt-28">
              <h2 id={slug(group.title)} className="label scroll-mt-28 border-b border-ink pb-3 text-bronze">
                {group.title}
              </h2>
              {group.items.map((item) => (
                <details key={item.id} id={item.id} className="group scroll-mt-28 border-b border-ink/15">
                  <summary className="flex cursor-pointer list-none items-baseline justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
                    <span className="font-serif text-[1.5rem] leading-snug">{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="relative h-3 w-3 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-px before:w-3 before:bg-current after:absolute after:left-1/2 after:top-0 after:h-3 after:w-px after:bg-current after:transition-transform group-open:after:scale-y-0"
                    />
                  </summary>
                  <div className="max-w-2xl space-y-4 pb-8 leading-relaxed text-ash">
                    {item.a.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                </details>
              ))}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

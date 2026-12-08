import type { Metadata } from "next";
import Image from "next/image";
import { Eyebrow, PageIntro } from "@/components/site/section";
import { ButtonLink } from "@/components/ui/button";
import mesaDining from "@/assets/stills/mesa-dining.jpg";

export const metadata: Metadata = {
  title: "About — A production studio for real estate",
  description:
    "Estate Studio is a specialised video production studio that turns authorised real estate photography into cinematic property films for agents, brokerages and photographers.",
  alternates: { canonical: "/about" },
};

const principles = [
  {
    t: "The property is the subject",
    d: "Typography, music and movement serve the home. If an effect draws attention to itself, it comes out.",
  },
  {
    t: "Accuracy before atmosphere",
    d: "We never add, enlarge or remove what a property contains. A beautiful film that misrepresents a home is a failed film.",
  },
  {
    t: "Technology behind the scenes",
    d: "AI-assisted motion lets us produce film from stills without another visit to the property. Editors and a quality review decide what reaches you.",
  },
  {
    t: "Plain communication",
    d: "Clear packages, honest estimates and a status page that only changes when the work does.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        label="About"
        title={
          <>
            A small studio with <em>one purpose.</em>
          </>
        }
        lede={
          <p>
            Estate Studio makes cinematic property films for real estate professionals — and nothing else. No listing
            portal, no general-purpose AI tool. Just carefully produced films of the homes you represent.
          </p>
        }
      />
      <section className="relative aspect-[21/9] min-h-[18rem] w-full overflow-hidden bg-night">
        <Image src={mesaDining} alt="" fill sizes="100vw" className="object-cover" />
        <p className="label absolute bottom-4 left-[clamp(1.25rem,4vw,3.5rem)] bg-night/75 px-2 py-1 text-mist">
          Studio-rendered demonstration still — fictional residence
        </p>
      </section>
      <section aria-labelledby="why-exist" className="frame py-24 md:py-32">
        <div className="grid gap-12 md:grid-cols-12">
          <Eyebrow className="text-bronze md:col-span-3 md:pt-3">Why we exist</Eyebrow>
          <div className="space-y-6 text-[1.1rem] leading-relaxed md:col-span-7">
            <p className="font-serif text-title">
              Agents invest in excellent photography. Video usually means another booking, another visit and another
              invoice.
            </p>
            <p className="text-ash">
              We start from the photographs you already have. With authorised images, a clear brief and modern
              production tools, a studio can produce a considered property film without a crew returning to the home.
              The craft — sequencing, pacing, grading, titling and checking every frame — stays with people.
            </p>
            <p className="text-ash">
              We are a new studio. You won&apos;t find invented client counts or borrowed logos here; our demonstration
              films show what we can make, and every client project will be presented with permission.
            </p>
          </div>
        </div>
      </section>
      <section aria-labelledby="principles" className="bg-stone py-24 md:py-32">
        <div className="frame">
          <Eyebrow className="text-bronze">How we work</Eyebrow>
          <h2 id="principles" className="mt-6 max-w-3xl font-serif text-headline">
            Four principles behind every film.
          </h2>
          <ol className="mt-14 grid gap-x-12 md:grid-cols-2">
            {principles.map((p, i) => (
              <li key={p.t} className="grid grid-cols-[3rem_1fr] border-t border-ink/20 py-8">
                <span className="font-serif text-[1.5rem] text-bronze" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-serif text-[1.6rem] leading-tight">{p.t}</h3>
                  <p className="mt-3 leading-relaxed text-ash">{p.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="frame flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
        <p className="max-w-2xl font-serif text-title">See what a film could look like for your listing.</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/work" variant="secondary" size="lg">
            View the work
          </ButtonLink>
          <ButtonLink href="/order" size="lg" arrow>
            Order a Video
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import { Eyebrow, PageIntro } from "@/components/site/section";
import { ButtonLink } from "@/components/ui/button";
import { turnaround, turnaroundLabel, uploadLimits } from "@/config/production";
import mesaBedroom from "@/assets/stills/mesa-bedroom.jpg";
import mesaKitchen from "@/assets/stills/mesa-kitchen.jpg";

export const metadata: Metadata = {
  title: "Process — How a property film is made",
  description:
    "How Estate Studio turns real estate photography into a cinematic property film: submission, creative direction, production, quality review, preview and final delivery.",
  alternates: { canonical: "/process" },
};

const stages = [
  {
    title: "Photography submission",
    you: "Upload authorised photographs of the property — ideally the full set from a professional real estate shoot.",
    us: "We check resolution, coverage and suitability for motion before anything else happens.",
  },
  {
    title: "Creative direction",
    you: "Choose a style, share the listing details worth featuring, and add branding if your package includes it.",
    us: "We confirm the brief and flag anything missing, so production starts from a complete picture.",
  },
  {
    title: "Production",
    you: "Nothing — this part is ours.",
    us: "An editor plans the scene sequence, produces restrained camera movement for each image using AI-assisted tools, then cuts, grades, titles and scores the film.",
  },
  {
    title: "Quality review",
    you: "Nothing yet.",
    us: "A second pass checks every frame against your photographs: property accuracy, architectural consistency, branding, typography, music licensing and export quality.",
  },
  {
    title: "Preview and revisions",
    you: "Watch a private preview in your dashboard. Approve it, or request changes within your package's revision rounds.",
    us: "We action revision requests and post an updated preview.",
  },
  {
    title: "Final delivery",
    you: "Download your approved films in every format your package includes.",
    us: "We keep your files available for download and remain on hand for questions.",
  },
];

export default function ProcessPage() {
  return (
    <>
      <PageIntro
        label="Process"
        title={
          <>
            A considered process, <em>from photograph to film.</em>
          </>
        }
        lede={
          <p>
            Six stages, each with a clear owner. Your dashboard shows which stage your film is in, and it only changes
            when the work actually moves.
          </p>
        }
      />

      <section aria-label="Production stages" className="frame pb-24 md:pb-32">
        <div className="hidden border-b border-ink grid-cols-12 pb-3 md:grid">
          <p className="label col-span-1 text-ash">Stage</p>
          <p className="label col-span-4 col-start-2 text-ash">&nbsp;</p>
          <p className="label col-span-3 col-start-6 text-ash">What you do</p>
          <p className="label col-span-4 col-start-9 text-ash">What we do</p>
        </div>
        <ol>
          {stages.map((s, i) => (
            <li key={s.title} className="grid gap-4 border-b border-ink/15 py-10 md:grid-cols-12 md:gap-6">
              <p className="font-serif text-[2.4rem] leading-none text-bronze md:col-span-1" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h2 className="font-serif text-[1.9rem] leading-tight md:col-span-4">
                <span className="sr-only">Stage {i + 1}: </span>
                {s.title}
              </h2>
              <div className="md:col-span-3">
                <p className="label text-ash md:hidden">What you do</p>
                <p className="mt-1 leading-relaxed md:mt-0">{s.you}</p>
              </div>
              <div className="md:col-span-4">
                <p className="label text-ash md:hidden">What we do</p>
                <p className="mt-1 leading-relaxed text-ash md:mt-0">{s.us}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="timing" className="bg-stone py-24 md:py-32">
        <div className="frame grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Eyebrow className="text-bronze">Timing</Eyebrow>
            <h2 id="timing" className="mt-6 font-serif text-headline">
              {turnaroundLabel()}.
            </h2>
          </div>
          <div className="space-y-5 leading-relaxed text-ash md:col-span-6 md:col-start-7 md:pt-12">
            <p>
              Production estimates begin once we have suitable photographs and every required project detail — not at
              the moment an order is placed. If something is missing, we pause the clock and tell you exactly what we
              need.
            </p>
            <p>
              Revision rounds are typically turned around in {turnaround.revisionBusinessDays.min}–
              {turnaround.revisionBusinessDays.max} business days.
              {turnaround.verified
                ? null
                : " These figures are estimates while we confirm studio capacity; your dashboard always shows the real status of your film."}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="photo-guide" className="frame py-24 md:py-32">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow className="text-bronze">Photography guidance</Eyebrow>
            <h2 id="photo-guide" className="mt-6 font-serif text-headline">
              Better photographs make better films.
            </h2>
            <div className="mt-10 grid grid-cols-2 gap-3" aria-hidden="true">
              <div className="relative aspect-[4/5]">
                <Image src={mesaKitchen} alt="" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
              </div>
              <div className="relative mt-12 aspect-[4/5]">
                <Image src={mesaBedroom} alt="" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
              </div>
            </div>
          </div>
          <dl className="lg:col-span-6 lg:col-start-7">
            {[
              {
                t: "Resolution",
                d: `At least ${uploadLimits.minimumLongEdge.toLocaleString()} pixels on the long edge; ${uploadLimits.recommendedLongEdge.toLocaleString()} or more is ideal. Camera movement needs room to crop without softening the image.`,
              },
              {
                t: "Light",
                d: "Clear, even exposure with straight verticals. Twilight exteriors make excellent opening and closing scenes.",
              },
              {
                t: "Variety",
                d: "Wide establishing views, each principal room, and a few details. Several angles of the main living spaces give the edit more to work with.",
              },
              {
                t: "Unaltered where possible",
                d: "Tell us about any virtual staging or significant retouching in your photographs, so the film represents the property accurately.",
              },
              {
                t: "Permission",
                d: "You must hold the rights to use the photographs for video production — usually through your agreement with the photographer. We ask you to confirm this with every order.",
              },
              {
                t: "Formats",
                d: "JPEG, PNG, WebP or HEIC, up to 30 MB each. Original files from your photographer are best; avoid screenshots or images saved from listing websites.",
              },
            ].map((item) => (
              <div key={item.t} className="grid gap-2 border-t border-ink/15 py-6 sm:grid-cols-[11rem_1fr] sm:gap-6">
                <dt className="font-medium">{item.t}</dt>
                <dd className="leading-relaxed text-ash">{item.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-ink/10 bg-paper">
        <div className="frame flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
          <p className="max-w-2xl font-serif text-title">Ready when your photographs are.</p>
          <ButtonLink href="/order" size="lg" arrow>
            Order a Video
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

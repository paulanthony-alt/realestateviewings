import Image from "next/image";
import Link from "next/link";
import { AmbientVideo } from "@/components/media/ambient-video";
import { FilmPlayer } from "@/components/media/film-player";
import { Eyebrow } from "@/components/site/section";
import { Arrow, ButtonLink } from "@/components/ui/button";
import { formatPrice, packages } from "@/config/packages";
import { turnaroundLabel } from "@/config/production";
import { formatDuration, heroFilm, portfolio, stillToMotion } from "@/content/portfolio";
import mesaBedroom from "@/assets/stills/mesa-bedroom.jpg";
import mesaDining from "@/assets/stills/mesa-dining.jpg";
import mesaGolden from "@/assets/stills/mesa-golden.jpg";
import mesaKitchen from "@/assets/stills/mesa-kitchen.jpg";
import mesaLiving from "@/assets/stills/mesa-living.jpg";
import mesaPool from "@/assets/stills/mesa-pool.jpg";
import mesaTwilight from "@/assets/stills/mesa-twilight.jpg";

export default function HomePage() {
  const [featured, ...others] = portfolio;
  const from = Math.min(...packages.map((p) => p.priceCents));

  return (
    <>
      {/* ------------------------------------------------------------ Hero */}
      <section className="on-dark grain relative flex min-h-[100svh] flex-col overflow-hidden bg-night text-mist">
        <AmbientVideo
          src={heroFilm.src}
          poster={heroFilm.poster}
          label="background film"
          controlClassName="absolute bottom-5 right-[clamp(1.25rem,4vw,3.5rem)] z-[3]"
          className="[&>video]:scale-[1.01]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] bg-[linear-gradient(to_top,rgba(21,20,18,0.92)_0%,rgba(21,20,18,0.55)_38%,rgba(21,20,18,0.05)_70%),linear-gradient(to_right,rgba(21,20,18,0.55),rgba(21,20,18,0)_60%)]"
        />
        {/* On narrow screens the copy covers most of the frame: an even scrim keeps it legible. */}
        <div aria-hidden="true" className="absolute inset-0 z-[1] bg-night/35 md:hidden" />
        <div className="frame relative z-[2] mt-auto pb-10 pt-40 md:pb-14">
          <div className="max-w-[60rem]">
            <Eyebrow className="rise text-mist/80">Cinematic property films</Eyebrow>
            <h1 className="rise mt-7 font-serif text-display [animation-delay:80ms]">
              Every property has a story. <em className="text-bronze-light">Give it motion.</em>
            </h1>
            <p className="rise mt-7 max-w-[36rem] text-[1.08rem] leading-relaxed text-mist/85 [animation-delay:160ms]">
              We turn your existing listing photography into professionally produced property films — ready for listing
              pages, social media and digital campaigns. No second shoot, no editing software.
            </p>
            <div className="rise mt-10 flex flex-wrap gap-3 [animation-delay:240ms]">
              <ButtonLink href="/order" variant="light" size="lg" arrow>
                Order a Video
              </ButtonLink>
              <ButtonLink href="/work" variant="ghost-light" size="lg">
                Explore Our Work
              </ButtonLink>
            </div>
          </div>
        </div>
        <div className="frame relative z-[2] border-t border-mist/15 py-5 pr-44 text-mist/70">
          <p className="label">{heroFilm.caption}</p>
        </div>
      </section>

      {/* ------------------------------------------------------------ The service, at a glance */}
      <section aria-labelledby="glance" className="frame py-24 md:py-36">
        <div className="grid gap-10 md:grid-cols-12">
          <Eyebrow className="text-bronze md:col-span-3 md:pt-3">What we make</Eyebrow>
          <h2 id="glance" className="font-serif text-title md:col-span-9 lg:col-span-8">
            Estate Studio produces cinematic films of real estate listings from the photographs you already have —
            sequenced, edited, scored and checked by people who care how a home is presented.
          </h2>
        </div>
        <dl className="mt-16 grid grid-cols-2 border-t border-ink/15 md:mt-24 md:grid-cols-4">
          {[
            { k: "Price", v: `From ${formatPrice(from)}`, d: "Per property, per package" },
            { k: "You provide", v: "Your photos", d: "Ideally from a professional shoot" },
            { k: "You receive", v: "16:9 and 9:16", d: "Landscape and vertical films" },
            { k: "Production", v: turnaroundLabel().replace("Estimated ", ""), d: "Estimate, from suitable material" },
          ].map((item, i) => (
            <div
              key={item.k}
              className={`border-b border-ink/15 py-7 pr-6 md:border-b-0 ${i % 2 === 1 ? "pl-6 md:pl-0" : ""} ${i > 0 ? "md:border-l md:pl-8" : ""} ${i % 2 === 1 ? "border-l border-ink/15 md:border-l" : ""}`}
            >
              <dt className="label text-ash">{item.k}</dt>
              <dd className="mt-4 font-serif text-[1.9rem] leading-none">{item.v}</dd>
              <dd className="mt-2 text-[0.88rem] text-ash">{item.d}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ------------------------------------------------------------ Screening room */}
      <section aria-labelledby="films" className="on-dark grain bg-night py-24 text-mist md:py-32">
        <div className="frame relative z-[2]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow className="text-bronze-light">Screening room</Eyebrow>
              <h2 id="films" className="mt-6 font-serif text-headline">
                Selected films
              </h2>
            </div>
            <p className="max-w-sm text-[0.95rem] leading-relaxed text-fog">
              The films below are demonstrations, produced from a studio-rendered, fictional residence. We will never
              present demonstration work as a client project.
            </p>
          </div>

          <div className="mt-14 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-9">
              <FilmPlayer
                src={featured.videoSrc}
                poster={featured.poster}
                title={`${featured.title} — demonstration film`}
                durationLabel={formatDuration(featured.durationSeconds)}
                sizes="(min-width: 1024px) 70vw, 100vw"
              />
            </div>
            <div className="flex flex-col lg:col-span-3">
              <p className="label text-bronze-light">Demonstration</p>
              <h3 className="mt-3 font-serif text-[2rem] leading-tight">{featured.title}</h3>
              <p className="mt-4 text-[0.95rem] leading-relaxed text-fog">{featured.description}</p>
              <dl className="mt-8 grid grid-cols-2 gap-y-4 border-t border-night-line pt-6 text-[0.9rem]">
                <dt className="label text-fog">Length</dt>
                <dd>{formatDuration(featured.durationSeconds)}</dd>
                <dt className="label text-fog">Format</dt>
                <dd>{featured.aspect}</dd>
                <dt className="label text-fog">Style</dt>
                <dd>{featured.styleLabel}</dd>
              </dl>
              <Link href={`/work/${featured.slug}`} className="group mt-8 inline-flex items-center gap-3 text-[0.95rem]">
                <span className="link-line">Open the film</span>
                <Arrow />
              </Link>
            </div>
          </div>

          <ul className="mt-16 grid gap-10 border-t border-night-line pt-12 sm:grid-cols-2 lg:grid-cols-12">
            {others.map((film) => (
              <li key={film.slug} className={film.aspect === "9:16" ? "lg:col-span-3" : "lg:col-span-6"}>
                <Link href={`/work/${film.slug}`} className="group block">
                  <div
                    className={`relative overflow-hidden ${film.aspect === "9:16" ? "aspect-[4/5]" : "aspect-video"}`}
                  >
                    <Image
                      src={film.poster}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-film)] group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-4">
                    <h3 className="font-serif text-[1.45rem] leading-tight">{film.title}</h3>
                    <span className="label shrink-0 text-fog">
                      {film.aspect} · {formatDuration(film.durationSeconds)}
                    </span>
                  </div>
                  <p className="label mt-2 text-bronze-light">Demonstration · {film.styleLabel}</p>
                </Link>
              </li>
            ))}
            <li className="flex flex-col justify-end lg:col-span-3">
              <p className="text-[0.95rem] leading-relaxed text-fog">
                Each film shows the length, format and editorial style a package produces.
              </p>
              <Link href="/work" className="group mt-5 inline-flex items-center gap-3 text-[0.95rem]">
                <span className="link-line">View the collection</span>
                <Arrow />
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------ Process */}
      <section aria-labelledby="process" className="frame py-24 md:py-36">
        <div className="grid gap-8 md:grid-cols-12">
          <Eyebrow className="text-bronze md:col-span-3 md:pt-4">The process</Eyebrow>
          <h2 id="process" className="font-serif text-headline md:col-span-8">
            Three steps for you. <br className="hidden md:block" />
            The careful work is ours.
          </h2>
        </div>

        <ol className="mt-16 md:mt-24">
          <ProcessStep
            n="01"
            title="Upload your photographs"
            text="Choose a package, tell us about the property and upload your listing photographs — the more varied the views, the richer the film. Suggest an order if you have one in mind."
          >
            <div className="grid grid-cols-3 gap-1.5 bg-stone p-1.5" aria-hidden="true">
              {[mesaGolden, mesaLiving, mesaKitchen, mesaBedroom, mesaDining, mesaPool].map((img, i) => (
                <div key={i} className="relative aspect-[3/2]">
                  <Image src={img} alt="" fill sizes="(min-width: 768px) 14vw, 30vw" className="object-cover" />
                  <span className="label absolute left-1.5 top-1.5 bg-limestone/90 px-1 text-[0.6rem] text-ink">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
              ))}
            </div>
          </ProcessStep>
          <ProcessStep
            n="02"
            title="We direct and produce the film"
            text="An editor plans the scene order and the movement for each image, produces the motion, then cuts, grades, titles and scores the film. Every frame is reviewed for accuracy before you see it."
          >
            <div className="relative aspect-[3/2] overflow-hidden" aria-hidden="true">
              <Image src={mesaLiving} alt="" fill sizes="(min-width: 768px) 42vw, 100vw" className="object-cover" />
              <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full text-mist" fill="none">
                <rect x="14" y="10" width="272" height="180" stroke="currentColor" strokeOpacity="0.45" strokeDasharray="3 4" />
                <rect x="56" y="38" width="196" height="130" stroke="currentColor" strokeWidth="1.2" />
                <path d="M30 22 L52 34" stroke="currentColor" strokeWidth="1.2" />
                <path d="M46 34 h6 v-6" stroke="currentColor" strokeWidth="1.2" />
              </svg>
              <p className="label absolute bottom-3 left-3 bg-night/75 px-2 py-1 text-mist">Scene 02 · slow push-in · 4.5s</p>
            </div>
          </ProcessStep>
          <ProcessStep
            n="03"
            title="Receive your finished films"
            text="Review a private preview, request changes within your package's revision rounds, then download the final files — landscape for listing pages, vertical for social."
          >
            <div className="flex items-end gap-3" aria-hidden="true">
              <figure className="w-[68%]">
                <div className="relative aspect-video">
                  <Image src={mesaTwilight} alt="" fill sizes="(min-width: 768px) 28vw, 60vw" className="object-cover" />
                </div>
                <figcaption className="label mt-2 text-ash">Landscape · 16:9</figcaption>
              </figure>
              <figure className="w-[22%]">
                <div className="relative aspect-[9/16]">
                  <Image
                    src={mesaTwilight}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 10vw, 20vw"
                    className="object-cover object-[62%_50%]"
                  />
                </div>
                <figcaption className="label mt-2 text-ash">Vertical · 9:16</figcaption>
              </figure>
            </div>
          </ProcessStep>
        </ol>
        <Link href="/process" className="group mt-14 inline-flex items-center gap-3 text-[0.95rem]">
          <span className="link-line">The full production process</span>
          <Arrow />
        </Link>
      </section>

      {/* ------------------------------------------------------------ Still to motion */}
      <section aria-labelledby="still" className="bg-stone py-24 md:py-32">
        <div className="frame grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow className="text-bronze">From a single photograph</Eyebrow>
            <h2 id="still" className="mt-6 font-serif text-title">
              Movement planned around what the photograph actually shows.
            </h2>
            <p className="mt-6 leading-relaxed text-ash">
              Our films are photo-based: each scene begins as one of your images. We add considered camera movement
              and pacing — we do not add rooms, widen spaces, remove fixtures or invent views. Every film is checked
              against the source photographs before delivery.
            </p>
            <Link href="/faq#accuracy" className="group mt-8 inline-flex items-center gap-3 text-[0.95rem]">
              <span className="link-line">How we protect accuracy</span>
              <Arrow />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            <figure>
              <div className="relative aspect-video">
                <Image
                  src={stillToMotion.still}
                  alt="Source still: the pool terrace of the fictional Mesa House, studio-rendered."
                  fill
                  sizes="(min-width: 1024px) 32vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="label mt-3 flex justify-between text-ash">
                <span>Source still</span>
                <span>1 image</span>
              </figcaption>
            </figure>
            <figure>
              <FilmPlayer
                src={stillToMotion.clip}
                poster={stillToMotion.still}
                title="The same still, as an eight-second scene"
                durationLabel="0:08"
                sizes="(min-width: 1024px) 32vw, (min-width: 640px) 50vw, 100vw"
              />
              <figcaption className="label mt-3 flex justify-between text-ash">
                <span>The scene</span>
                <span>8 seconds · demonstration</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Why agents */}
      <section aria-labelledby="why" className="frame py-24 md:py-36">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow className="text-bronze">For real estate professionals</Eyebrow>
            <h2 id="why" className="mt-6 font-serif text-headline">
              Made for the way agents work.
            </h2>
          </div>
          <dl className="grid gap-x-12 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
            {[
              {
                t: "No second visit",
                d: "Films are made from photography you have already commissioned, so there is nothing further to schedule at the property.",
              },
              {
                t: "One order, every format",
                d: "Landscape for listing pages and brokerage sites; vertical for reels and stories. Delivered together, consistent in grade and titling.",
              },
              {
                t: "Considered presentation",
                d: "Restrained motion, licensed music and typography used sparingly — the property stays the subject of every frame.",
              },
              {
                t: "Clear status, start to finish",
                d: "Your dashboard shows exactly where each film is, from review to delivery. Status only changes when the work does.",
              },
            ].map((item) => (
              <div key={item.t} className="border-t border-ink/15 py-8">
                <dt className="font-serif text-[1.6rem] leading-tight">{item.t}</dt>
                <dd className="mt-3 leading-relaxed text-ash">{item.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------------ Pricing preview */}
      <section aria-labelledby="pricing" className="border-t border-ink/10 bg-paper py-24 md:py-32">
        <div className="frame">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow className="text-bronze">Pricing</Eyebrow>
              <h2 id="pricing" className="mt-6 font-serif text-headline">
                Priced per property.
              </h2>
            </div>
            <p className="max-w-sm leading-relaxed text-ash">
              Three packages, each including editing, licensed music and revision rounds. No subscriptions.
            </p>
          </div>
          <ul className="mt-14 grid border-t border-ink md:grid-cols-3">
            {packages.map((p, i) => (
              <li
                key={p.id}
                className={`relative flex flex-col py-9 md:px-8 ${i > 0 ? "border-t border-ink/15 md:border-l md:border-t-0" : "md:pl-0"} ${i === packages.length - 1 ? "md:pr-0" : ""}`}
              >
                {p.recommended ? (
                  <p className="label absolute top-0 -translate-y-1/2 bg-paper pr-3 text-bronze md:left-8">
                    Studio recommendation
                  </p>
                ) : null}
                <h3 className="font-serif text-[1.9rem] leading-none">{p.name}</h3>
                <p className="mt-3 text-ash">{p.summary}</p>
                <p className="mt-8 flex items-baseline gap-2">
                  <span className="font-serif text-[3rem] leading-none">{formatPrice(p.priceCents)}</span>
                  <span className="text-[0.85rem] text-ash">per property</span>
                </p>
                <p className="label mt-6 text-ash">
                  {p.durationLabel} · {p.formats.length > 1 ? "Landscape + vertical" : "Landscape"} ·{" "}
                  {p.includedRevisionRounds} revision {p.includedRevisionRounds === 1 ? "round" : "rounds"}
                </p>
              </li>
            ))}
          </ul>
          <Link href="/pricing" className="group mt-6 inline-flex items-center gap-3 text-[0.95rem]">
            <span className="link-line">Compare packages in detail</span>
            <Arrow />
          </Link>
        </div>
      </section>

      {/* ------------------------------------------------------------ Closing */}
      <section aria-labelledby="closing" className="on-dark relative overflow-hidden bg-night text-mist">
        <Image src={mesaGolden} alt="" fill sizes="100vw" className="object-cover opacity-70" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_right,rgba(21,20,18,0.9),rgba(21,20,18,0.35)_65%,rgba(21,20,18,0.15))]" />
        <div className="frame relative py-32 md:py-44">
          <h2 id="closing" className="max-w-2xl font-serif text-headline">
            Your next listing, <em>in motion.</em>
          </h2>
          <p className="mt-6 max-w-md leading-relaxed text-mist/85">
            Start an order in a few minutes. We review every submission before production begins and tell you if
            anything more is needed.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/order" variant="light" size="lg" arrow>
              Order a Video
            </ButtonLink>
            <ButtonLink href="/contact" variant="ghost-light" size="lg">
              Ask a question
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}

function ProcessStep({ n, title, text, children }: { n: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="grid gap-8 border-t border-ink/15 py-12 md:grid-cols-12 md:gap-10 md:py-16">
      <p className="font-serif text-[3.5rem] leading-none text-bronze md:col-span-2" aria-hidden="true">
        {n}
      </p>
      <div className="md:col-span-4">
        <h3 className="font-serif text-[1.9rem] leading-tight">
          <span className="sr-only">Step {Number(n)}: </span>
          {title}
        </h3>
        <p className="mt-4 max-w-md leading-relaxed text-ash">{text}</p>
      </div>
      <div className="md:col-span-5 md:col-start-8">{children}</div>
    </li>
  );
}

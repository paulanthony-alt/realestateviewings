import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FilmPlayer } from "@/components/media/film-player";
import { Eyebrow } from "@/components/site/section";
import { Arrow, ButtonLink } from "@/components/ui/button";
import { formatDuration, portfolio } from "@/content/portfolio";

export const metadata: Metadata = {
  title: "Work — Property film collection",
  description:
    "Demonstration property films by Estate Studio: cinematic, photo-based real estate videos in landscape and vertical formats.",
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  const featured = portfolio.find((f) => f.featured) ?? portfolio[0];
  const rest = portfolio.filter((f) => f.slug !== featured.slug);

  return (
    <div className="on-dark grain bg-night text-mist">
      <section className="frame relative z-[2] pb-16 pt-36 md:pt-44">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <Eyebrow className="text-bronze-light">The collection</Eyebrow>
            <h1 className="rise mt-7 font-serif text-headline">Films, not slideshows.</h1>
          </div>
          <div className="text-fog md:col-span-4 md:col-start-9 md:self-end">
            <p className="leading-relaxed">
              Every film here is a <strong className="font-medium text-mist">demonstration</strong>, produced from a
              fictional residence that we modelled and rendered in the studio. Client films will appear here only with
              the client&apos;s permission, and will always be labelled as such.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="featured-title" className="frame relative z-[2] pb-20">
        <FilmPlayer
          src={featured.videoSrc}
          poster={featured.poster}
          title={`${featured.title} — demonstration film`}
          durationLabel={formatDuration(featured.durationSeconds)}
          preloadPoster
          sizes="(min-width: 1472px) 1360px, 100vw"
        />
        <div className="mt-8 grid gap-8 border-t border-night-line pt-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="label text-bronze-light">Featured · Demonstration</p>
            <h2 id="featured-title" className="mt-3 font-serif text-title">
              {featured.title}
            </h2>
          </div>
          <p className="leading-relaxed text-fog md:col-span-4">{featured.description}</p>
          <div className="md:col-span-3 md:text-right">
            <p className="label text-fog">
              {featured.aspect} · {formatDuration(featured.durationSeconds)} · {featured.styleLabel}
            </p>
            <Link href={`/work/${featured.slug}`} className="group mt-4 inline-flex items-center gap-3">
              <span className="link-line">Film details</span>
              <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="More films" className="frame relative z-[2] border-t border-night-line py-20">
        <ul className="grid gap-x-10 gap-y-16 md:grid-cols-12">
          {rest.map((film) => (
            <li key={film.slug} className={film.aspect === "9:16" ? "md:col-span-4" : "md:col-span-8"}>
              <Link href={`/work/${film.slug}`} className="group block">
                <div className={`relative overflow-hidden ${film.aspect === "9:16" ? "aspect-[4/5]" : "aspect-video"}`}>
                  <Image
                    src={film.poster}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 60vw, 100vw"
                    className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-film)] group-hover:scale-[1.03]"
                  />
                  <span className="label absolute left-4 top-4 bg-night/80 px-2 py-1 text-mist">Demonstration</span>
                </div>
                <div className="mt-5 flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[1.8rem] leading-tight">{film.title}</h2>
                  <p className="label text-fog">
                    {film.aspect} · {formatDuration(film.durationSeconds)} · {film.styleLabel}
                  </p>
                </div>
                <p className="mt-3 max-w-xl leading-relaxed text-fog">{film.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="frame relative z-[2] flex flex-col items-start justify-between gap-8 border-t border-night-line py-20 md:flex-row md:items-center">
        <p className="max-w-xl font-serif text-title">Have a listing in mind? We&apos;ll review your photographs first.</p>
        <ButtonLink href="/order" variant="light" size="lg" arrow>
          Order a Video
        </ButtonLink>
      </section>
    </div>
  );
}

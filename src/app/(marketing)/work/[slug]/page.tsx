import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilmPlayer } from "@/components/media/film-player";
import { Arrow } from "@/components/ui/button";
import { formatDuration, getFilm, portfolio } from "@/content/portfolio";

export function generateStaticParams() {
  return portfolio.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const film = getFilm(slug);
  if (!film) return {};
  const kind = film.classification === "demonstration" ? "Demonstration film" : "Property film";
  return {
    title: `${film.title} — ${kind}`,
    description: `${kind}, ${film.aspect}, ${formatDuration(film.durationSeconds)}. ${film.description}`.slice(0, 300),
    alternates: { canonical: `/work/${film.slug}` },
    openGraph: { images: [{ url: film.poster.src, width: film.poster.width, height: film.poster.height }] },
  };
}

export default async function FilmPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const film = getFilm(slug);
  if (!film) notFound();

  const index = portfolio.findIndex((f) => f.slug === film.slug);
  const next = portfolio[(index + 1) % portfolio.length];
  const vertical = film.aspect === "9:16";

  return (
    <article className="on-dark grain min-h-dvh bg-night text-mist">
      <div className="frame relative z-[2] pb-20 pt-28 md:pt-32">
        <nav aria-label="Breadcrumb" className="label text-fog">
          <Link href="/work" className="link-line">
            Work
          </Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{film.title}</span>
        </nav>

        <div className={`mt-8 ${vertical ? "grid gap-12 lg:grid-cols-12" : ""}`}>
          <div className={vertical ? "mx-auto w-full max-w-[26rem] lg:col-span-5" : ""}>
            <FilmPlayer
              src={film.videoSrc}
              poster={film.poster}
              title={`${film.title} — ${film.classification} film`}
              aspect={film.aspect}
              durationLabel={formatDuration(film.durationSeconds)}
              preloadPoster
              sizes={vertical ? "420px" : "(min-width: 1472px) 1360px, 100vw"}
            />
          </div>

          <div className={vertical ? "lg:col-span-6 lg:col-start-7" : "mt-10 grid gap-10 md:grid-cols-12"}>
            <header className={vertical ? "" : "md:col-span-5"}>
              <p className="label text-bronze-light">
                {film.classification === "demonstration" ? "Demonstration film" : "Client film"}
              </p>
              <h1 className="mt-4 font-serif text-headline">{film.title}</h1>
            </header>
            <div className={vertical ? "mt-8" : "md:col-span-6 md:col-start-7"}>
              <p className="text-[1.05rem] leading-relaxed text-mist/90">{film.description}</p>
              <dl className="mt-10 grid grid-cols-[8rem_1fr] gap-y-4 border-t border-night-line pt-6 text-[0.95rem]">
                <dt className="label pt-1 text-fog">Category</dt>
                <dd>{film.category}</dd>
                <dt className="label pt-1 text-fog">Length</dt>
                <dd>{formatDuration(film.durationSeconds)}</dd>
                <dt className="label pt-1 text-fog">Aspect ratio</dt>
                <dd>{film.aspect}</dd>
                <dt className="label pt-1 text-fog">Style</dt>
                <dd>{film.styleLabel}</dd>
                {film.propertyFacts?.map((f) => (
                  <div key={f.label} className="contents">
                    <dt className="label pt-1 text-fog">{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-8 border-l-2 border-bronze-light pl-4 text-[0.9rem] leading-relaxed text-fog">
                {film.provenance}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-20 flex flex-col justify-between gap-6 border-t border-night-line pt-8 sm:flex-row sm:items-center">
          <Link href="/work" className="link-line label text-fog">
            All films
          </Link>
          <Link href={`/work/${next.slug}`} className="group inline-flex items-center gap-4">
            <span className="label text-fog">Next</span>
            <span className="font-serif text-[1.6rem]">{next.title}</span>
            <Arrow />
          </Link>
        </div>
      </div>
    </article>
  );
}

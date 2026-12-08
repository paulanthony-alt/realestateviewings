import Link from "next/link";
import { Wordmark } from "@/components/site/wordmark";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="frame flex h-20 items-center">
        <Wordmark tone="dark" />
      </header>
      <main id="main" className="frame flex flex-1 flex-col justify-center py-20">
        <p className="label text-ash">404</p>
        <h1 className="mt-4 max-w-2xl font-serif text-headline">This page isn&rsquo;t here.</h1>
        <p className="mt-5 max-w-md leading-relaxed text-ash">
          The link may be out of date, or the page may be private to a signed-in account.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-6">
          <ButtonLink href="/" arrow>
            Return home
          </ButtonLink>
          <Link href="/work" className="link-line">
            See the work
          </Link>
          <Link href="/dashboard" className="link-line">
            Your projects
          </Link>
        </div>
      </main>
    </div>
  );
}

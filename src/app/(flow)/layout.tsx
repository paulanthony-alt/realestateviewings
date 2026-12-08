import Link from "next/link";
import { Wordmark } from "@/components/site/wordmark";

/** Focused layout for the ordering flow: no marketing navigation to distract. */
export default function FlowLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-ink/10 bg-limestone">
        <div className="frame flex h-[4.5rem] items-center justify-between">
          <Wordmark />
          <Link href="/" className="link-line text-[0.9rem] text-ash hover:text-ink">
            Exit<span className="sr-only"> ordering and return to the website</span>
          </Link>
        </div>
      </header>
      <main id="main" className="frame flex-1 py-12 md:py-16">
        {children}
      </main>
      <footer className="frame border-t border-ink/10 py-6 text-[0.82rem] text-ash">
        Questions while ordering?{" "}
        <Link href="/contact" className="underline underline-offset-4">
          Contact us
        </Link>{" "}
        ·{" "}
        <Link href="/faq" className="underline underline-offset-4">
          FAQ
        </Link>
      </footer>
    </>
  );
}

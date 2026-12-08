import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignInForm } from "@/components/forms/auth-forms";
import { AuthShell } from "@/components/site/auth-shell";
import { Notice } from "@/components/site/section";
import { safeNext } from "@/lib/domain/schemas";
import { backendMode } from "@/lib/env";
import { getViewer } from "@/lib/services/session";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: true },
};

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthShell
      title="Welcome back."
      intro={<p>Sign in to follow your films, review previews and download finished files.</p>}
    >
      <Suspense fallback={<div className="h-72" />}>
        <SignInBody searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function SignInBody({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const mode = backendMode();
  if (mode !== "none" && (await getViewer())) redirect(next);
  return (
    <>
      {mode === "none" ? (
        <div className="mb-8">
          <Notice title="Accounts aren't connected yet" tone="warning">
            Customer accounts need the production backend, which hasn&apos;t been configured in this environment.
            You can still <Link href="/contact" className="underline underline-offset-4">contact us</Link>.
          </Notice>
        </div>
      ) : null}
      {mode === "local" ? (
        <p className="label mb-6 text-bronze">Local development backend</p>
      ) : null}
      <SignInForm next={next} disabled={mode === "none"} />
      <p className="mt-10 border-t border-ink/15 pt-6 text-ash">
        New to Estate Studio?{" "}
        <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="link-line text-ink">
          Create an account
        </Link>
      </p>
    </>
  );
}

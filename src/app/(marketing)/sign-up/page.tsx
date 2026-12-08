import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignUpForm } from "@/components/forms/auth-forms";
import { AuthShell } from "@/components/site/auth-shell";
import { Notice } from "@/components/site/section";
import { safeNext } from "@/lib/domain/schemas";
import { backendMode } from "@/lib/env";
import { getViewer } from "@/lib/services/session";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: true },
};

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <AuthShell
      title="Create your account."
      intro={<p>An account keeps your photographs, previews and finished films private to you.</p>}
    >
      <Suspense fallback={<div className="h-96" />}>
        <SignUpBody searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function SignUpBody({ searchParams }: { searchParams: PageProps<"/sign-up">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const mode = backendMode();
  if (mode !== "none" && (await getViewer())) redirect(next);
  return (
    <>
      {mode === "none" ? (
        <div className="mb-8">
          <Notice title="Accounts aren't connected yet" tone="warning">
            Sign-up needs the production backend, which hasn&apos;t been configured in this environment.
          </Notice>
        </div>
      ) : null}
      <SignUpForm next={next} disabled={mode === "none"} />
      <p className="mt-10 border-t border-ink/15 pt-6 text-ash">
        Already have an account?{" "}
        <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="link-line text-ink">
          Sign in
        </Link>
      </p>
    </>
  );
}

import type { Metadata } from "next";
import { ResetRequestForm } from "@/components/forms/auth-forms";
import { AuthShell } from "@/components/site/auth-shell";
import { Notice } from "@/components/site/section";
import { backendMode } from "@/lib/env";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ResetPage() {
  const mode = backendMode();
  return (
    <AuthShell title="Reset your password." intro={<p>We&apos;ll email you a link to choose a new password.</p>}>
      {mode !== "supabase" ? (
        <div className="mb-8">
          <Notice title="Recovery email unavailable here" tone="warning">
            Password recovery emails are sent by the production backend, which isn&apos;t configured in this
            environment.
          </Notice>
        </div>
      ) : null}
      <ResetRequestForm disabled={mode !== "supabase"} />
    </AuthShell>
  );
}

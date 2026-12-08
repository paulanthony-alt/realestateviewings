import type { Metadata } from "next";
import { Suspense } from "react";
import { UpdatePasswordForm } from "@/components/forms/auth-forms";
import { AuthShell } from "@/components/site/auth-shell";
import { requireUser } from "@/lib/services/session";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function UpdatePasswordPage() {
  return (
    <AuthShell title="Choose a new password.">
      <Suspense fallback={<div className="h-48" />}>
        <Gate />
      </Suspense>
    </AuthShell>
  );
}

async function Gate() {
  await requireUser("/account/update-password");
  return <UpdatePasswordForm />;
}

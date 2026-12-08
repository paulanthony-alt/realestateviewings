import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app/app-header";
import { requireUser } from "@/lib/services/session";

export const metadata: Metadata = {
  title: { default: "Your projects", template: "%s — Estate Studio" },
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  const { viewer } = await requireUser("/dashboard");
  return (
    <>
      <AppHeader viewer={viewer} area="customer" />
      <main id="main" className="frame flex-1 py-12 md:py-16">
        {children}
      </main>
    </>
  );
}

function ShellFallback() {
  return (
    <div className="frame py-16 text-ash" role="status">
      Loading your account…
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app/app-header";
import { requireAdmin } from "@/lib/services/session";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s — Studio" },
  robots: { index: false, follow: false },
};

/**
 * Every admin route is gated here AND again in each page and server action.
 * Non-administrators get a 404, so the console's existence is not revealed.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="frame py-16 text-ash" role="status">Loading…</div>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  const { viewer } = await requireAdmin();
  return (
    <>
      <AppHeader viewer={viewer} area="admin" />
      <main id="main" className="frame flex-1 py-10 md:py-12">
        {children}
      </main>
    </>
  );
}

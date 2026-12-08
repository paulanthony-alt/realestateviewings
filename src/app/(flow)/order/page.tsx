import type { Metadata } from "next";
import { Suspense } from "react";
import { getPackage, type PackageId } from "@/config/packages";
import { getBackend } from "@/lib/backend";
import { backendMode, paymentsEnabled } from "@/lib/env";
import { getViewer } from "@/lib/services/session";
import { OrderWizard } from "@/components/order/order-wizard";

export const metadata: Metadata = {
  title: "Order a video",
  description: "Commission a cinematic property film from your listing photography.",
  robots: { index: false, follow: true },
};

export default function OrderPage({ searchParams }: PageProps<"/order">) {
  return (
    <Suspense fallback={<p className="text-ash">Loading…</p>}>
      <OrderLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderLoader({ searchParams }: { searchParams: PageProps<"/order">["searchParams"] }) {
  const sp = await searchParams;
  const requested = typeof sp.package === "string" ? getPackage(sp.package) : undefined;
  const mode = backendMode();
  const viewer = mode === "none" ? null : await getViewer();

  let savedBranding = null;
  if (viewer) {
    const backend = await getBackend();
    const b = await backend?.serviceDb.first("brand_profiles", { user_id: viewer.id });
    if (b && (b.agent_name || b.brokerage_name)) {
      savedBranding = {
        agentName: b.agent_name ?? "",
        brokerageName: b.brokerage_name ?? "",
        contactLine: b.contact_line ?? "",
        primaryColor: b.primary_color ?? "",
        secondaryColor: b.secondary_color ?? "",
      };
    }
  }

  return (
    <OrderWizard
      initialPackage={(requested?.id as PackageId | undefined) ?? null}
      viewer={viewer ? { name: viewer.name, email: viewer.email } : null}
      backendAvailable={mode !== "none"}
      paymentsEnabled={paymentsEnabled()}
      savedBranding={savedBranding}
    />
  );
}

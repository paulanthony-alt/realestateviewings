import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandingForm, ProfileForm } from "@/components/app/customer-forms";
import { requireUser } from "@/lib/services/session";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<p className="text-ash">Loading settings…</p>}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  const { viewer, backend } = await requireUser("/dashboard/settings");
  const db = backend.serviceDb;
  const [profile, brand] = await Promise.all([
    db.first("profiles", { id: viewer.id }),
    db.first("brand_profiles", { user_id: viewer.id }),
  ]);

  return (
    <>
      <div className="border-b border-ink pb-8">
        <p className="label text-ash">Account</p>
        <h1 className="mt-3 font-serif text-headline">Settings</h1>
      </div>

      <section aria-labelledby="profile" className="grid gap-8 border-b border-ink/15 py-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 id="profile" className="font-serif text-title">
            Profile
          </h2>
          <p className="mt-2 max-w-xs text-[0.92rem] leading-relaxed text-ash">Used for project correspondence only.</p>
        </div>
        <div className="max-w-xl md:col-span-7 md:col-start-6">
          <ProfileForm
            initial={{
              email: viewer.email,
              fullName: profile?.full_name ?? "",
              phone: profile?.phone ?? "",
              company: profile?.company ?? "",
            }}
          />
        </div>
      </section>

      <section aria-labelledby="branding" className="grid gap-8 border-b border-ink/15 py-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 id="branding" className="font-serif text-title">
            Branding
          </h2>
          <p className="mt-2 max-w-xs text-[0.92rem] leading-relaxed text-ash">
            Saved details are suggested on new orders for packages that include a branded end card. You can still change them
            per order.
          </p>
        </div>
        <div className="max-w-xl md:col-span-7 md:col-start-6">
          <BrandingForm
            initial={{
              agentName: brand?.agent_name ?? "",
              brokerageName: brand?.brokerage_name ?? "",
              contactLine: brand?.contact_line ?? "",
              primaryColor: brand?.primary_color ?? "",
              secondaryColor: brand?.secondary_color ?? "",
            }}
          />
        </div>
      </section>

      <section aria-labelledby="security" className="grid gap-8 py-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 id="security" className="font-serif text-title">
            Security and data
          </h2>
        </div>
        <div className="max-w-xl space-y-4 leading-relaxed md:col-span-7 md:col-start-6">
          <p>
            <Link href="/account/update-password" className="link-line">
              Change your password
            </Link>
          </p>
          <p className="text-[0.92rem] text-ash">
            To export or delete your account and the photographs you&rsquo;ve uploaded, <Link href="/contact" className="link-line">contact the studio</Link>.
            See the <Link href="/privacy" className="link-line">privacy notice</Link> for how long files are kept.
          </p>
        </div>
      </section>
    </>
  );
}

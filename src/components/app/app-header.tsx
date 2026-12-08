import Link from "next/link";
import { signOutAction } from "@/app/actions/auth";
import { Wordmark } from "@/components/site/wordmark";
import type { Viewer } from "@/lib/services/session";

export function AppHeader({ viewer, area }: { viewer: Viewer; area: "customer" | "admin" }) {
  const links =
    area === "admin"
      ? [
          { href: "/admin", label: "Orders" },
          { href: "/admin/customers", label: "Customers" },
          { href: "/admin/inquiries", label: "Inquiries" },
        ]
      : [
          { href: "/dashboard", label: "Projects" },
          { href: "/order", label: "New order" },
          { href: "/dashboard/settings", label: "Settings" },
        ];
  return (
    <header className={`border-b ${area === "admin" ? "border-night-line bg-night text-mist on-dark" : "border-ink/10 bg-limestone"}`}>
      <div className="frame flex min-h-[4.5rem] flex-wrap items-center justify-between gap-x-8 gap-y-2 py-3">
        <div className="flex items-baseline gap-4">
          <Wordmark tone={area === "admin" ? "light" : "dark"} />
          {area === "admin" ? <span className="label text-bronze-light">Console</span> : null}
        </div>
        <nav aria-label={area === "admin" ? "Studio" : "Account"} className="order-3 w-full sm:order-none sm:w-auto">
          <ul className="flex gap-6 text-[0.9rem]">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="link-line">
                  {l.label}
                </Link>
              </li>
            ))}
            {area === "customer" && viewer.role === "admin" ? (
              <li>
                <Link href="/admin" className="link-line text-bronze">
                  Studio
                </Link>
              </li>
            ) : null}
            {area === "admin" ? (
              <li>
                <Link href="/dashboard" className="link-line text-fog">
                  Customer view
                </Link>
              </li>
            ) : null}
          </ul>
        </nav>
        <form action={signOutAction} className="flex items-center gap-4 text-[0.85rem]">
          <span className={`hidden md:inline ${area === "admin" ? "text-fog" : "text-ash"}`}>{viewer.email}</span>
          <button type="submit" className="link-line">
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}

import Link from "next/link";
import { site } from "@/config/site";
import { Wordmark } from "./wordmark";

const columns = [
  {
    title: "Studio",
    links: [
      { href: "/work", label: "Work" },
      { href: "/process", label: "Process" },
      { href: "/pricing", label: "Pricing" },
      { href: "/about", label: "About" },
    ],
  },
  {
    title: "Clients",
    links: [
      { href: "/order", label: "Order a video" },
      { href: "/faq", label: "Questions" },
      { href: "/sign-in", label: "Sign in" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  const { email, phone, serviceArea } = site.contact;
  return (
    <footer className="on-dark grain bg-night text-mist">
      <div className="frame grid gap-14 pb-10 pt-20 md:grid-cols-12">
        <div className="md:col-span-5">
          <Wordmark tone="light" />
          <p className="mt-6 max-w-sm text-[0.95rem] leading-relaxed text-fog">
            A production studio for real estate professionals. We turn authorised listing photography into cinematic
            property films — sequenced, edited and finished by people, with AI-assisted motion as one of our tools.
          </p>
          <dl className="mt-8 space-y-2 text-[0.9rem]">
            {email ? (
              <div className="flex gap-3">
                <dt className="label w-16 pt-1 text-fog">Email</dt>
                <dd>
                  <a className="link-line" href={`mailto:${email}`}>
                    {email}
                  </a>
                </dd>
              </div>
            ) : null}
            {phone ? (
              <div className="flex gap-3">
                <dt className="label w-16 pt-1 text-fog">Phone</dt>
                <dd>
                  <a className="link-line" href={`tel:${phone.replace(/[^+\d]/g, "")}`}>
                    {phone}
                  </a>
                </dd>
              </div>
            ) : null}
            {serviceArea ? (
              <div className="flex gap-3">
                <dt className="label w-16 pt-1 text-fog">Area</dt>
                <dd>{serviceArea}</dd>
              </div>
            ) : null}
            {!email && !phone ? (
              <div>
                <dd className="text-fog">
                  <Link href="/contact" className="link-line text-mist">
                    Send us a message
                  </Link>{" "}
                  — direct contact details will be published at launch.
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-6 md:col-start-7">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="label text-fog">{col.title}</h2>
              <ul className="mt-5 space-y-3 text-[0.95rem]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="link-line">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="frame relative z-[2] flex flex-col gap-3 border-t border-night-line py-6 text-[0.8rem] text-fog sm:flex-row sm:justify-between">
        <p>
          © <CopyrightYear /> {site.legal.entityName ?? site.name}. Films are produced from customer-supplied
          photography and may include AI-assisted motion.
        </p>
        <p>Demonstration work on this site uses studio-rendered, fictional properties.</p>
      </div>
    </footer>
  );
}

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

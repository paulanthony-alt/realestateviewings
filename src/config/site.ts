/**
 * Site identity and contact details.
 *
 * OWNER ACTION REQUIRED: contact fields are intentionally empty. The website
 * never invents an address, phone number, email or social account — fields
 * left `null` are simply not rendered (or rendered as a clearly-marked
 * placeholder in development). Set them via environment variables.
 */
export const site = {
  name: "Estate Studio",
  shortDescription:
    "Cinematic property films produced from your existing real estate photography.",
  /** Canonical origin used for metadata, sitemap and absolute URLs. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null,
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || null,
    /** Service area statement, e.g. "Serving agents across North America". */
    serviceArea: process.env.NEXT_PUBLIC_SERVICE_AREA || null,
    /** Business hours statement for the contact page. */
    hours: process.env.NEXT_PUBLIC_BUSINESS_HOURS || null,
  },
  legal: {
    /** Registered business name for legal pages, once it exists. */
    entityName: process.env.NEXT_PUBLIC_LEGAL_ENTITY || null,
    /** Date the owner last reviewed the legal pages. null = not yet reviewed. */
    lastReviewed: null as string | null,
  },
} as const;

export type Site = typeof site;

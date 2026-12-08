/**
 * Packages, add-ons and commercial policy.
 *
 * Every price, allowance and deliverable shown anywhere on the site is read
 * from this file. Orders snapshot the package at submission time, so editing
 * a price here never changes an existing order.
 *
 * STATUS: provisional. Prices and deliverables are proposals awaiting owner
 * approval. Money is stored in integer minor units (cents).
 */

export type DeliveryFormat = "landscape" | "vertical" | "square";

export type PackageId = "essential" | "signature" | "premier";

export interface FilmPackage {
  id: PackageId;
  name: string;
  priceCents: number;
  currency: "USD";
  /** Short editorial line shown beneath the name. */
  summary: string;
  durationLabel: string;
  durationSeconds: { min: number; max: number };
  /** Delivery formats included in the package price. */
  formats: DeliveryFormat[];
  includedRevisionRounds: number;
  photos: { min: number; recommended: number; max: number };
  includes: string[];
  branding: "none" | "standard" | "custom";
  /** Visually emphasised as the studio's recommendation (not a popularity claim). */
  recommended?: boolean;
}

export const packages: FilmPackage[] = [
  {
    id: "essential",
    name: "Essential Film",
    priceCents: 9900,
    currency: "USD",
    summary: "A concise cinematic introduction to a listing.",
    durationLabel: "20–30 seconds",
    durationSeconds: { min: 20, max: 30 },
    formats: ["landscape"],
    includedRevisionRounds: 1,
    photos: { min: 8, recommended: 12, max: 20 },
    branding: "none",
    includes: [
      "One landscape (16:9) film",
      "Photo-based cinematic movement",
      "Professional editing and colour",
      "Licensed background music",
      "Optional property title card",
      "One revision round",
    ],
  },
  {
    id: "signature",
    name: "Signature Film",
    priceCents: 19900,
    currency: "USD",
    summary: "A fuller narrative, delivered for listings and social.",
    durationLabel: "45–60 seconds",
    durationSeconds: { min: 45, max: 60 },
    formats: ["landscape", "vertical"],
    includedRevisionRounds: 2,
    photos: { min: 15, recommended: 22, max: 35 },
    branding: "standard",
    recommended: true,
    includes: [
      "Landscape (16:9) and vertical (9:16) films",
      "Extended scene sequencing",
      "Agent or brokerage branding",
      "Property title and selected listing details",
      "Professional editing and transitions",
      "Licensed background music",
      "Two revision rounds",
    ],
  },
  {
    id: "premier",
    name: "Premier Film",
    priceCents: 34900,
    currency: "USD",
    summary: "Personal creative direction for a signature listing.",
    durationLabel: "60–90 seconds",
    durationSeconds: { min: 60, max: 90 },
    formats: ["landscape", "vertical"],
    includedRevisionRounds: 2,
    photos: { min: 20, recommended: 30, max: 50 },
    branding: "custom",
    includes: [
      "Landscape (16:9) and vertical (9:16) films",
      "Additional short promotional cutdowns",
      "Personal creative direction",
      "Custom typography and branding",
      "Expanded editing and production",
      "Licensed background music",
      "Two revision rounds",
    ],
  },
];

export interface AddOn {
  id: string;
  name: string;
  description: string;
  priceCents: number | null;
  /**
   * Paid add-ons stay disabled until the owner confirms pricing and the
   * operational process. Disabled add-ons are listed as "on request".
   */
  enabled: boolean;
}

export const addOns: AddOn[] = [
  {
    id: "extra-format",
    name: "Additional format",
    description: "A square (1:1) or other aspect-ratio edit of your film.",
    priceCents: null,
    enabled: false,
  },
  {
    id: "social-cutdowns",
    name: "Social cutdowns",
    description: "Short 6–15 second edits for stories and paid placements.",
    priceCents: null,
    enabled: false,
  },
  {
    id: "extra-revision",
    name: "Additional revision round",
    description: "One further round of changes beyond your package allowance.",
    priceCents: null,
    enabled: false,
  },
  {
    id: "custom-branding",
    name: "Custom branding",
    description: "Bespoke title design built around your brand guidelines.",
    priceCents: null,
    enabled: false,
  },
];

/** Commercial policies — each requires owner approval before launch. */
export const policies = {
  revisionDefinition:
    "A revision round is one consolidated list of changes to a delivered preview — for example re-ordering scenes, adjusting pacing, changing a title or swapping the music track. Requests that require new photography or a different package are quoted separately.",
  unsuitablePhotos:
    "If submitted photographs are too low in resolution, too few, or unsuitable for motion, we pause the project and tell you exactly what is needed before production begins. Nothing is produced until the material is suitable.",
  cancellation:
    "You can cancel without charge before production starts. Cancellation terms once production has begun will be confirmed before payment is introduced.",
  refunds:
    "Refund terms are being finalised and will be published before online payment is enabled.",
} as const;

export function getPackage(id: string | null | undefined): FilmPackage | undefined {
  return packages.find((p) => p.id === id);
}

export function formatPrice(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export const formatLabels: Record<DeliveryFormat, string> = {
  landscape: "Landscape 16:9",
  vertical: "Vertical 9:16",
  square: "Square 1:1",
};

/**
 * Production configuration: turnaround language, upload limits, styles.
 *
 * Turnaround estimates are deliberately NOT guarantees. Until the owner has
 * verified studio capacity, `turnaround.verified` stays false and the site
 * describes timing as an estimate that begins once suitable material arrives.
 */

export const turnaround = {
  verified: false,
  /** Shown as "typically N–M business days" once verified. */
  businessDays: { min: 3, max: 5 },
  revisionBusinessDays: { min: 1, max: 2 },
} as const;

export function turnaroundLabel(): string {
  const { min, max } = turnaround.businessDays;
  return turnaround.verified
    ? `Typically ${min}–${max} business days`
    : `Estimated ${min}–${max} business days`;
}

export const uploadLimits = {
  acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
  acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"],
  maxFileBytes: 30 * 1024 * 1024,
  maxTotalBytes: 900 * 1024 * 1024,
  /** Recommended long-edge resolution in pixels. */
  recommendedLongEdge: 3000,
  minimumLongEdge: 1600,
  logo: {
    acceptedMimeTypes: ["image/png", "image/svg+xml", "image/jpeg", "image/webp"],
    maxFileBytes: 5 * 1024 * 1024,
  },
  deliverable: {
    acceptedMimeTypes: ["video/mp4", "video/quicktime", "video/webm"],
    maxFileBytes: 2 * 1024 * 1024 * 1024,
  },
} as const;

export type StyleId = "luxury-editorial" | "modern-architectural" | "warm-residential" | "contemporary-cinematic";

export interface FilmStyle {
  id: StyleId;
  name: string;
  description: string;
  pacing: string;
}

/**
 * Styles change the edit — pacing, colour, typography, music — never the
 * property itself.
 */
export const filmStyles: FilmStyle[] = [
  {
    id: "luxury-editorial",
    name: "Luxury Editorial",
    description: "Unhurried movement, generous holds and refined serif titling.",
    pacing: "Slow",
  },
  {
    id: "modern-architectural",
    name: "Modern Architectural",
    description: "Clean lines and precise, symmetrical motion that follows the architecture.",
    pacing: "Measured",
  },
  {
    id: "warm-residential",
    name: "Warm Residential",
    description: "Soft, natural colour and gentle movement that feels lived-in.",
    pacing: "Relaxed",
  },
  {
    id: "contemporary-cinematic",
    name: "Contemporary Cinematic",
    description: "Deeper contrast and confident cuts, timed closely to the music.",
    pacing: "Dynamic",
  },
];

export const propertyTypes = [
  "Single-family home",
  "Condominium / apartment",
  "Townhouse",
  "Estate / luxury residence",
  "Vacation / second home",
  "Land with structures",
  "Multi-family",
  "Commercial",
  "Other",
] as const;

export const musicPreferences = [
  { id: "studio-choice", label: "Studio's choice" },
  { id: "ambient", label: "Ambient and minimal" },
  { id: "piano", label: "Piano and strings" },
  { id: "modern", label: "Modern and rhythmic" },
  { id: "none", label: "No music (silent delivery)" },
] as const;

import { z } from "zod";
import { packages } from "@/config/packages";
import { filmStyles, musicPreferences, propertyTypes, uploadLimits } from "@/config/production";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Optional non-negative number entered as text. Empty → undefined. */
const optionalNumber = (opts: { max: number; integer?: boolean; label: string }) =>
  z
    .union([z.string(), z.number()])
    .optional()
    .transform((v, ctx) => {
      if (v === undefined || v === "") return undefined;
      const n = typeof v === "number" ? v : Number(String(v).replace(/[,\s$]/g, ""));
      if (!Number.isFinite(n) || n < 0 || n > opts.max || (opts.integer && !Number.isInteger(n))) {
        ctx.addIssue({ code: "custom", message: `Enter a valid ${opts.label}.` });
        return z.NEVER;
      }
      return n;
    });

export const packageIdSchema = z.enum(packages.map((p) => p.id) as [string, ...string[]], {
  error: "Choose a package.",
});

export const propertySchema = z.object({
  title: optionalText(120),
  address: optionalText(300),
  propertyType: z.enum(propertyTypes, { error: "Choose the property type." }),
  listingPrice: optionalNumber({ max: 10_000_000_000, label: "listing price" }),
  bedrooms: optionalNumber({ max: 99, integer: true, label: "number of bedrooms" }),
  bathrooms: optionalNumber({ max: 99, label: "number of bathrooms" }),
  squareFeet: optionalNumber({ max: 1_000_000, integer: true, label: "square footage" }),
  highlights: optionalText(1500),
  listingUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || /^https?:\/\/[^\s]+\.[^\s]+/i.test(v), "Enter a full web address starting with https://"),
  instructions: optionalText(3000),
});
export type PropertyInput = z.input<typeof propertySchema>;
export type PropertyValues = z.output<typeof propertySchema>;

const hex = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => !v || /^#[0-9a-fA-F]{6}$/.test(v), "Use a hex colour like #1C1A17.");

export const brandingSchema = z.object({
  agentName: optionalText(120),
  brokerageName: optionalText(160),
  contactLine: optionalText(200),
  primaryColor: hex,
  secondaryColor: hex,
});

export const creativeSchema = z.object({
  style: z.enum(filmStyles.map((s) => s.id) as [string, ...string[]], { error: "Choose a style." }),
  formats: z.array(z.enum(["landscape", "vertical", "square"])).min(1, "Choose at least one format."),
  music: z.enum(musicPreferences.map((m) => m.id) as [string, ...string[]]),
  includeBranding: z.boolean(),
  branding: brandingSchema.optional(),
  notes: optionalText(2000),
});
export type CreativeValues = z.output<typeof creativeSchema>;

export const acknowledgementsSchema = z.object({
  rights: z.literal(true, { error: "Please confirm you have permission to use these photographs." }),
  aiDisclosure: z.literal(true, { error: "Please acknowledge that AI-assisted motion may be used." }),
  accuracyReview: z.literal(true, { error: "Please confirm you will review the film before publishing it." }),
  portfolioConsent: z.boolean().default(false),
});

export const uploadRequestSchema = z.object({
  orderId: z.uuid(),
  kind: z.enum(["source_photo", "brand_logo"]),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().max(100),
  size: z.number().int().positive(),
});

export function validateUploadMeta(input: { kind: "source_photo" | "brand_logo"; mimeType: string; size: number; fileName: string }):
  | { ok: true }
  | { ok: false; error: string } {
  const limits = input.kind === "brand_logo" ? uploadLimits.logo : uploadLimits;
  const mime = input.mimeType.toLowerCase();
  const ext = input.fileName.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
  const allowedMime = (limits.acceptedMimeTypes as readonly string[]).includes(mime);
  const allowedExt = input.kind === "brand_logo" || (uploadLimits.acceptedExtensions as readonly string[]).includes(ext);
  if (!allowedMime || !allowedExt) {
    return {
      ok: false,
      error:
        input.kind === "brand_logo"
          ? "Logos must be PNG, SVG, JPEG or WebP."
          : "This file type isn't supported. Please use JPEG, PNG, WebP or HEIC photographs.",
    };
  }
  if (input.size > limits.maxFileBytes) {
    return { ok: false, error: `This file is larger than ${Math.round(limits.maxFileBytes / 1024 / 1024)} MB.` };
  }
  return { ok: true };
}

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Please tell us your name.").max(200),
  email: z.email("Enter a valid email address.").max(320),
  company: optionalText(200),
  topic: z.enum(["general", "order", "pricing", "partnership", "privacy"]).default("general"),
  message: z.string().trim().min(10, "Please write a little more (at least 10 characters).").max(5000),
  // honeypot: real people never fill this in
  website: z.string().max(0).optional(),
});

export const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Please tell us your name.").max(120),
  email: z.email("Enter a valid email address."),
  password: z.string().min(10, "Use at least 10 characters.").max(200),
});

export const revisionSchema = z.object({
  orderId: z.uuid(),
  message: z.string().trim().min(10, "Please describe the changes you'd like (at least 10 characters).").max(5000),
});

export const profileSchema = z.object({
  fullName: optionalText(120),
  phone: optionalText(40),
  company: optionalText(160),
});

/** Allows only same-site relative paths for post-login redirects. */
export function safeNext(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

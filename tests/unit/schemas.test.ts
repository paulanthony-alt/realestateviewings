import { describe, expect, it } from "vitest";
import {
  acknowledgementsSchema,
  brandingSchema,
  contactSchema,
  propertySchema,
  safeNext,
  signUpSchema,
  validateUploadMeta,
} from "@/lib/domain/schemas";
import { uploadLimits } from "@/config/production";

describe("safeNext", () => {
  it("keeps same-site relative paths", () => {
    expect(safeNext("/dashboard/orders/abc")).toBe("/dashboard/orders/abc");
  });
  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", 42, null])(
    "rejects %s",
    (v) => {
      expect(safeNext(v)).toBe("/dashboard");
    },
  );
});

describe("propertySchema", () => {
  it("requires a property type", () => {
    expect(propertySchema.safeParse({}).success).toBe(false);
  });
  it("accepts a minimal property and coerces numbers", () => {
    const r = propertySchema.safeParse({ propertyType: "Townhouse", bedrooms: "3", listingPrice: "" });
    expect(r.success).toBe(true);
  });
  it("rejects listing URLs without a scheme", () => {
    expect(propertySchema.safeParse({ propertyType: "Townhouse", listingUrl: "example.com/listing" }).success).toBe(false);
  });
  it("rejects negative counts", () => {
    expect(propertySchema.safeParse({ propertyType: "Townhouse", bedrooms: "-1" }).success).toBe(false);
  });
});

describe("acknowledgements", () => {
  it("requires rights, AI disclosure and accuracy review", () => {
    expect(acknowledgementsSchema.safeParse({ rights: true, aiDisclosure: true, accuracyReview: false }).success).toBe(false);
    expect(acknowledgementsSchema.safeParse({ rights: true, aiDisclosure: true, accuracyReview: true }).success).toBe(true);
  });
  it("defaults portfolio consent to false", () => {
    const r = acknowledgementsSchema.parse({ rights: true, aiDisclosure: true, accuracyReview: true });
    expect(r.portfolioConsent).toBe(false);
  });
});

describe("upload validation", () => {
  const ok = { kind: "source_photo" as const, mimeType: "image/jpeg", fileName: "kitchen.jpg", size: 1024 };
  it("accepts a JPEG photograph", () => expect(validateUploadMeta(ok).ok).toBe(true));
  it("rejects disguised executables", () => {
    expect(validateUploadMeta({ ...ok, fileName: "kitchen.exe" }).ok).toBe(false);
    expect(validateUploadMeta({ ...ok, mimeType: "application/x-msdownload" }).ok).toBe(false);
  });
  it("rejects video in the photo uploader", () => {
    expect(validateUploadMeta({ ...ok, mimeType: "video/mp4", fileName: "tour.mp4" }).ok).toBe(false);
  });
  it("enforces the per-file size limit", () => {
    expect(validateUploadMeta({ ...ok, size: uploadLimits.maxFileBytes + 1 }).ok).toBe(false);
  });
});

describe("other forms", () => {
  it("rejects malformed brand colours", () => {
    expect(brandingSchema.safeParse({ primaryColor: "red" }).success).toBe(false);
    expect(brandingSchema.safeParse({ primaryColor: "#1C1A17" }).success).toBe(true);
  });
  it("trips the contact honeypot", () => {
    const base = { name: "A", email: "a@example.test", message: "Hello there, a question." };
    expect(contactSchema.safeParse(base).success).toBe(true);
    expect(contactSchema.safeParse({ ...base, website: "spam" }).success).toBe(false);
  });
  it("requires 10-character passwords", () => {
    expect(signUpSchema.safeParse({ fullName: "A", email: "a@example.test", password: "short" }).success).toBe(false);
  });
});

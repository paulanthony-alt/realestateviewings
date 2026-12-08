import { describe, expect, it } from "vitest";
import { canonical, safeObjectPath, verifySignedParams } from "@/lib/backend/local/storage";
import { sign } from "@/lib/backend/local/crypto";
import { formatPrice, getPackage, packages } from "@/config/packages";
import { QA_ITEMS, qaComplete } from "@/lib/domain/qa";
import { instructionViolations } from "@/lib/generation/provider";

describe("safeObjectPath", () => {
  it("accepts normal object keys", () => {
    expect(safeObjectPath("user/order/asset.jpg")).toBe("user/order/asset.jpg");
  });
  it.each(["../etc/passwd", "a/../../b", "/abs/path", "a\\b", "a//b", "a/./b", "a/b c", ""])("rejects %s", (p) => {
    expect(safeObjectPath(p)).toBeNull();
  });
});

describe("signed local storage URLs", () => {
  const future = String(Math.floor(Date.now() / 1000) + 600);
  const params = { b: "order-uploads", p: "u/o/a.jpg", m: "GET" as const, e: future };
  const query = (over: Record<string, string> = {}, sig = sign(canonical(params))) =>
    new URLSearchParams({ ...params, s: sig, ...over });

  it("verifies an untampered URL", () => {
    expect(verifySignedParams(query())).not.toBeNull();
  });
  it("rejects a changed path", () => {
    expect(verifySignedParams(query({ p: "other/o/a.jpg" }))).toBeNull();
  });
  it("rejects a switched method", () => {
    expect(verifySignedParams(query({ m: "PUT" }))).toBeNull();
  });
  it("rejects an extended expiry", () => {
    expect(verifySignedParams(query({ e: String(Number(future) + 1000) }))).toBeNull();
  });
  it("rejects an expired URL even with a valid signature", () => {
    const past = { ...params, e: String(Math.floor(Date.now() / 1000) - 10) };
    expect(verifySignedParams(new URLSearchParams({ ...past, s: sign(canonical(past)) }))).toBeNull();
  });
});

describe("packages", () => {
  it("has three packages with ascending prices", () => {
    expect(packages.map((p) => p.priceCents)).toEqual([...packages.map((p) => p.priceCents)].sort((a, b) => a - b));
  });
  it("keeps photo bounds consistent", () => {
    for (const p of packages) {
      expect(p.photos.min).toBeLessThanOrEqual(p.photos.recommended);
      expect(p.photos.recommended).toBeLessThanOrEqual(p.photos.max);
    }
  });
  it("formats prices", () => {
    expect(formatPrice(19900)).toBe("$199");
    expect(getPackage("nonexistent")).toBeUndefined();
  });
});

describe("QA and generation guardrails", () => {
  it("requires every checklist item", () => {
    const all = Object.fromEntries(QA_ITEMS.map((i) => [i.key, { checked: true, by: "x", at: "t" }]));
    expect(qaComplete(all)).toBe(true);
    const { property_accuracy: _omit, ...missing } = all;
    expect(qaComplete(missing)).toBe(false);
  });
  it("flags instructions that would alter the property", () => {
    expect(instructionViolations("Slow push-in toward the fireplace")).toEqual([]);
    expect(instructionViolations("Add a pool in the garden")).not.toEqual([]);
    expect(instructionViolations("remove the power lines")).not.toEqual([]);
  });
});

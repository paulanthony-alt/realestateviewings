import { describe, expect, it } from "vitest";
import {
  adminTransitions,
  canAdminTransition,
  canCustomerTransition,
  customerMilestones,
  isOrderStatus,
  milestoneIndex,
  ORDER_STATUSES,
} from "@/lib/domain/status";

describe("order status workflow", () => {
  it("defines transitions for every status", () => {
    for (const s of ORDER_STATUSES) expect(adminTransitions[s]).toBeDefined();
  });

  it("only allows transitions into known statuses", () => {
    for (const s of ORDER_STATUSES) for (const t of adminTransitions[s]) expect(isOrderStatus(t)).toBe(true);
  });

  it("treats delivered and cancelled as terminal", () => {
    expect(adminTransitions.delivered).toEqual([]);
    expect(adminTransitions.cancelled).toEqual([]);
  });

  it("does not let the studio skip QA on the way to a preview", () => {
    expect(canAdminTransition("in_production", "preview_available")).toBe(false);
    expect(canAdminTransition("quality_review", "preview_available")).toBe(true);
  });

  it("does not let the studio deliver before approval", () => {
    expect(canAdminTransition("preview_available", "delivered")).toBe(false);
    expect(canAdminTransition("approved", "delivered")).toBe(true);
  });

  it("limits customers to their own decisions", () => {
    expect(canCustomerTransition("draft", "submitted")).toBe(true);
    expect(canCustomerTransition("preview_available", "approved")).toBe(true);
    expect(canCustomerTransition("preview_available", "revision_requested")).toBe(true);
    expect(canCustomerTransition("submitted", "delivered")).toBe(false);
    expect(canCustomerTransition("in_production", "approved")).toBe(false);
    expect(canCustomerTransition("approved", "delivered")).toBe(false);
  });

  it("maps every status onto the customer timeline", () => {
    for (const s of ORDER_STATUSES) {
      const i = milestoneIndex(s);
      expect(i).toBeGreaterThanOrEqual(-1);
      expect(i).toBeLessThan(customerMilestones.length);
    }
    expect(milestoneIndex("delivered")).toBe(customerMilestones.length - 1);
  });

  it("rejects unknown status strings", () => {
    expect(isOrderStatus("paid")).toBe(false);
    expect(isOrderStatus(undefined)).toBe(false);
  });
});

/**
 * Order production states and the transitions between them.
 *
 * The visible status only changes when one of these transitions is recorded
 * on the server. There are no simulated percentages.
 */

export const ORDER_STATUSES = [
  "draft",
  "submitted",
  "awaiting_payment",
  "under_review",
  "awaiting_materials",
  "in_production",
  "quality_review",
  "preview_available",
  "revision_requested",
  "approved",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const statusLabels: Record<OrderStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  awaiting_payment: "Awaiting payment",
  under_review: "Under review",
  awaiting_materials: "Awaiting materials",
  in_production: "In production",
  quality_review: "Quality review",
  preview_available: "Preview available",
  revision_requested: "Revision requested",
  approved: "Approved",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Customer-facing explanation of each state. */
export const statusDescriptions: Record<OrderStatus, string> = {
  draft: "This order hasn't been submitted yet.",
  submitted: "We've received your order and will review your photographs shortly.",
  awaiting_payment: "Your order is ready to begin once payment is complete.",
  under_review: "We're reviewing your photographs and brief before production.",
  awaiting_materials: "We need something more from you before production can begin. See the latest message below.",
  in_production: "Your film is being produced.",
  quality_review: "Your film is in our final quality review.",
  preview_available: "A preview is ready. Approve it or request changes.",
  revision_requested: "We've received your revision request and are working on it.",
  approved: "You've approved the film. We're preparing your final files.",
  delivered: "Your final films are ready to download.",
  cancelled: "This order was cancelled.",
};

/** Broad grouping used for dashboard filters and status styling. */
export type StatusTone = "neutral" | "active" | "attention" | "done" | "closed";

export const statusTone: Record<OrderStatus, StatusTone> = {
  draft: "neutral",
  submitted: "active",
  awaiting_payment: "attention",
  under_review: "active",
  awaiting_materials: "attention",
  in_production: "active",
  quality_review: "active",
  preview_available: "attention",
  revision_requested: "active",
  approved: "active",
  delivered: "done",
  cancelled: "closed",
};

/** Transitions an administrator may make. */
export const adminTransitions: Record<OrderStatus, OrderStatus[]> = {
  draft: ["cancelled"],
  submitted: ["under_review", "awaiting_payment", "cancelled"],
  awaiting_payment: ["under_review", "cancelled"],
  under_review: ["awaiting_materials", "in_production", "cancelled"],
  awaiting_materials: ["under_review", "in_production", "cancelled"],
  in_production: ["quality_review", "awaiting_materials", "cancelled"],
  quality_review: ["in_production", "preview_available"],
  preview_available: ["in_production"],
  revision_requested: ["in_production", "quality_review", "preview_available"],
  approved: ["delivered", "in_production"],
  delivered: [],
  cancelled: [],
};

/** Transitions a customer may cause through their own actions. */
export const customerTransitions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  draft: ["submitted"],
  awaiting_materials: ["under_review"],
  preview_available: ["revision_requested", "approved"],
};

export function canAdminTransition(from: OrderStatus, to: OrderStatus): boolean {
  return adminTransitions[from]?.includes(to) ?? false;
}

export function canCustomerTransition(from: OrderStatus, to: OrderStatus): boolean {
  return customerTransitions[from]?.includes(to) ?? false;
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Ordered milestones shown on the customer timeline. */
export const customerMilestones: { key: OrderStatus; label: string }[] = [
  { key: "submitted", label: "Submitted" },
  { key: "under_review", label: "Review" },
  { key: "in_production", label: "Production" },
  { key: "quality_review", label: "Quality review" },
  { key: "preview_available", label: "Preview" },
  { key: "delivered", label: "Delivered" },
];

/** Which milestone index a status corresponds to (for the timeline). */
export function milestoneIndex(status: OrderStatus): number {
  switch (status) {
    case "draft":
      return -1;
    case "submitted":
    case "awaiting_payment":
      return 0;
    case "under_review":
    case "awaiting_materials":
      return 1;
    case "in_production":
    case "revision_requested":
      return 2;
    case "quality_review":
      return 3;
    case "preview_available":
    case "approved":
      return 4;
    case "delivered":
      return 5;
    case "cancelled":
      return -1;
  }
}

export const PAYMENT_STATUSES = ["not_required", "unpaid", "pending", "paid", "failed", "refunded", "cancelled"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const paymentLabels: Record<PaymentStatus, string> = {
  not_required: "Not yet invoiced",
  unpaid: "Unpaid",
  pending: "Payment pending",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
  cancelled: "Payment cancelled",
};

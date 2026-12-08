/**
 * Video-generation provider boundary.
 *
 * Today every generation attempt is run by a producer in the provider's own
 * tools and logged by hand (ManualProvider). This interface is the seam a
 * future automated integration plugs into — see docs/INTEGRATIONS.md for the
 * staged plan, approval gates and cost controls.
 *
 * Nothing here calls a network API. No Higgsfield endpoint, request shape or
 * credential format is assumed: those must come from the provider's official
 * documentation when (and if) automation is authorised.
 */

export interface GenerationRequest {
  orderId: string;
  /** Short-lived signed URL of the source photograph. */
  sourceImageUrl: string;
  /** Camera motion only. Must never ask for added, removed or altered features. */
  cameraMotion: string;
  instructions: string;
  durationSeconds: number;
  aspect: "16:9" | "9:16" | "1:1";
  /** Stable key so a retried submission is not billed twice. */
  idempotencyKey: string;
}

export type GenerationStatus =
  | { state: "queued" | "running"; externalJobId: string }
  | { state: "succeeded"; externalJobId: string; outputUrl: string; costCents?: number }
  | { state: "failed"; externalJobId?: string; error: string };

export interface GenerationProvider {
  readonly id: string;
  readonly automated: boolean;
  submit(req: GenerationRequest): Promise<GenerationStatus>;
  poll(externalJobId: string): Promise<GenerationStatus>;
}

export class ProviderNotConfiguredError extends Error {
  constructor(provider: string) {
    super(`${provider} automation is not configured. Record attempts manually from the admin order page.`);
  }
}

/** The current workflow: a producer runs the job by hand and logs it. */
export const manualProvider: GenerationProvider = {
  id: "manual",
  automated: false,
  async submit() {
    throw new ProviderNotConfiguredError("Manual provider");
  },
  async poll() {
    throw new ProviderNotConfiguredError("Manual provider");
  },
};

/**
 * Placeholder for a future Higgsfield integration. Intentionally unimplemented:
 * it must be written against Higgsfield's official API documentation, behind
 * HIGGSFIELD_AUTOMATION_ENABLED, with per-order spend caps and human approval
 * of every job before submission.
 */
export const higgsfieldProvider: GenerationProvider = {
  id: "higgsfield",
  automated: true,
  async submit() {
    throw new ProviderNotConfiguredError("Higgsfield");
  },
  async poll() {
    throw new ProviderNotConfiguredError("Higgsfield");
  },
};

export function getGenerationProvider(): GenerationProvider {
  // Automation stays off until explicitly authorised and implemented.
  return manualProvider;
}

/** Guardrail applied to any instruction before it could be sent to a provider. */
const FORBIDDEN = [/\badd(ing)?\b.*\b(room|pool|window|furniture|feature)/i, /\bremov(e|ing)\b/i, /\breplace\b/i, /\bextend\b/i, /\benlarge\b/i, /\bchange the (view|floor|wall|ceiling)/i];
export function instructionViolations(text: string): string[] {
  return FORBIDDEN.filter((r) => r.test(text)).map((r) => r.source);
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  listDraftAssetsAction,
  saveCreativeAction,
  saveDraftAction,
  submitOrderAction,
} from "@/app/actions/orders";
import { getPackage, type PackageId } from "@/config/packages";
import { PayButton } from "@/components/app/pay-button";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/site/section";
import { PhotoUploader } from "./photo-uploader";
import { StepCreative } from "./step-creative";
import { StepPackage } from "./step-package";
import { StepProperty } from "./step-property";
import { StepReview, type Acks } from "./step-review";
import { emptyBranding, emptyProperty, STEPS, type BrandingDraft, type CreativeDraft, type ViewerInfo, type WizardState } from "./types";

const STORAGE_KEY = "estate-studio:order-draft:v1";

function initialState(initialPackage: PackageId | null, branding: BrandingDraft | null): WizardState {
  return {
    version: 1,
    step: initialPackage ? 1 : 0,
    reached: initialPackage ? 1 : 0,
    packageId: initialPackage,
    property: emptyProperty,
    creative: {
      style: "",
      formats: [],
      music: "studio-choice",
      includeBranding: Boolean(branding),
      branding: branding ?? emptyBranding,
      notes: "",
    },
    orderId: null,
    reference: null,
    photoCount: 0,
  };
}

export function OrderWizard({
  initialPackage,
  viewer,
  backendAvailable,
  paymentsEnabled,
  savedBranding,
}: {
  initialPackage: PackageId | null;
  viewer: ViewerInfo | null;
  backendAvailable: boolean;
  paymentsEnabled: boolean;
  savedBranding: BrandingDraft | null;
}) {
  const [state, setState] = useState<WizardState>(() => initialState(initialPackage, savedBranding));
  const [hydrated, setHydrated] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ message?: string; fields?: Record<string, string> }>({});
  const [submitted, setSubmitted] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Restore saved progress (localStorage) after mount.
  useEffect(() => {
    let restored: WizardState | null = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WizardState;
        if (parsed.version === 1) restored = parsed;
      }
    } catch {}
    if (restored) {
      if (initialPackage && initialPackage !== restored.packageId && !restored.orderId) {
        restored = { ...restored, packageId: initialPackage };
      }
      if (!viewer && restored.orderId) restored = { ...restored, orderId: null, reference: null };
      setState(restored);
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A stored draft may have been submitted or deleted elsewhere — verify it.
  useEffect(() => {
    if (!hydrated || !viewer || !state.orderId) return;
    listDraftAssetsAction(state.orderId).then((r) => {
      if (!r.ok || r.data?.status !== "draft") {
        setState((s) => ({ ...s, orderId: null, reference: null, photoCount: 0, step: Math.min(s.step, 1) }));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || submitted) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state, hydrated, submitted]);

  const go = useCallback((step: number) => {
    setError({});
    setState((s) => ({ ...s, step, reached: Math.max(s.reached, step) }));
    requestAnimationFrame(() => {
      headingRef.current?.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, []);

  const pkg = getPackage(state.packageId);

  async function saveProperty(property: WizardState["property"]) {
    setState((s) => ({ ...s, property }));
    if (!viewer || !backendAvailable) {
      go(2);
      return;
    }
    setPending(true);
    const r = await saveDraftAction({ orderId: state.orderId, packageId: state.packageId!, property });
    setPending(false);
    if (!r.ok) {
      setError({ message: r.error, fields: r.fieldErrors });
      return;
    }
    setState((s) => ({ ...s, property, orderId: r.data!.orderId, reference: r.data!.reference }));
    go(2);
  }

  async function saveCreative(creative: CreativeDraft) {
    setState((s) => ({ ...s, creative }));
    setPending(true);
    const r = await saveCreativeAction(state.orderId!, creative);
    setPending(false);
    if (!r.ok) {
      setError({ message: r.error, fields: r.fieldErrors });
      return;
    }
    go(4);
  }

  async function submit(acks: Acks) {
    setPending(true);
    const r = await submitOrderAction(state.orderId!, acks);
    setPending(false);
    if (!r.ok) {
      setError({ message: r.error, fields: r.fieldErrors });
      return;
    }
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setSubmitted(r.data!.reference);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  if (submitted) {
    return (
      <div className="max-w-2xl py-6">
        <p className="label text-bronze">Order {submitted}</p>
        <h1 ref={headingRef} tabIndex={-1} className="mt-5 font-serif text-headline outline-none">
          Thank you. Your request is with the studio.
        </h1>
        <p className="mt-6 text-[1.05rem] leading-relaxed text-ash">
          We&apos;ll review your photographs and brief, and confirm the details{paymentsEnabled ? "" : " and payment"} with
          you before production begins. Your dashboard shows the status of your film at every stage.
        </p>
        {paymentsEnabled && state.orderId ? (
          <div className="mt-10 border-t border-ink/15 pt-8">
            <p className="mb-5 text-[0.95rem] leading-relaxed">
              Pay securely now to place the order in the production queue. You can also pay later from your dashboard.
            </p>
            <PayButton orderId={state.orderId} label="Pay now" />
          </div>
        ) : null}
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/dashboard" size="lg" arrow={!paymentsEnabled} variant={paymentsEnabled ? "secondary" : "primary"}>
            Go to your projects
          </ButtonLink>
          <ButtonLink href="/" variant="secondary" size="lg">
            Back to the website
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <aside className="lg:col-span-3">
        <h1 ref={headingRef} tabIndex={-1} className="font-serif text-[2.4rem] leading-none outline-none">
          Order a film
        </h1>
        {state.reference ? <p className="label mt-3 text-ash">Draft {state.reference}</p> : null}
        <nav aria-label="Order progress" className="mt-8">
          <ol className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-0 lg:border-l lg:border-ink/15">
            {STEPS.map((label, i) => {
              const current = state.step === i;
              const reachable = i <= state.reached && hydrated;
              return (
                <li key={label} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => reachable && !current && go(i)}
                    disabled={!reachable}
                    aria-current={current ? "step" : undefined}
                    className={`flex items-baseline gap-3 border-b-2 px-1 py-2 text-left text-[0.92rem] transition-colors lg:-ml-px lg:w-full lg:border-b-0 lg:border-l-2 lg:px-4 lg:py-2.5 ${
                      current ? "border-ink font-medium text-ink" : reachable ? "border-transparent text-ash hover:text-ink" : "border-transparent text-ash/50"
                    }`}
                  >
                    <span className="label text-[0.65rem]">{String(i + 1).padStart(2, "0")}</span>
                    <span className={current ? "" : "hidden sm:inline"}>{label}</span>
                    {i < state.step ? <span className="sr-only">(completed)</span> : null}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        {pkg && state.step > 0 ? (
          <div className="mt-10 hidden border-t border-ink/15 pt-6 lg:block">
            <p className="label text-ash">Selected</p>
            <p className="mt-2 font-serif text-[1.4rem]">{pkg.name}</p>
            <p className="text-ash">{pkg.durationLabel}</p>
          </div>
        ) : null}
      </aside>

      <section className="lg:col-span-8 lg:col-start-5" aria-live="off">
        {!hydrated ? (
          <p className="text-ash">Loading your order…</p>
        ) : state.step === 0 || !pkg ? (
          <StepPackage
            value={state.packageId}
            onChange={(id) => setState((s) => ({ ...s, packageId: id }))}
            onNext={() => go(1)}
          />
        ) : state.step === 1 ? (
          <StepProperty
            value={state.property}
            onBack={() => go(0)}
            onSubmit={saveProperty}
            pending={pending}
            serverError={error.message}
            serverFieldErrors={error.fields}
          />
        ) : state.step === 2 ? (
          <div>
            <h2 className="font-serif text-title">Your photographs</h2>
            <p className="mt-3 max-w-xl text-ash">
              Upload the full set from your shoot if you can — exteriors, every principal room and a few details. The{" "}
              {pkg.name} uses {pkg.photos.min}–{pkg.photos.max} images.{" "}
              <Link href="/process#photo-guide" className="underline underline-offset-4" target="_blank">
                Photography guidance
              </Link>
            </p>
            <div className="mt-10">
              {!backendAvailable ? (
                <Notice title="Online ordering isn't connected yet" tone="warning">
                  Photo uploads need the production backend, which hasn&apos;t been configured in this environment. Your
                  package and property details are saved in this browser. Please{" "}
                  <Link href="/contact" className="underline underline-offset-4">
                    contact us
                  </Link>{" "}
                  and we&apos;ll arrange your order directly.
                </Notice>
              ) : !viewer ? (
                <div className="border-t border-ink pt-8">
                  <p className="font-serif text-[1.7rem] leading-tight">Create an account to upload photographs.</p>
                  <p className="mt-3 max-w-lg text-ash">
                    Your photographs, previews and finished films are stored privately and linked to your account. Your
                    progress so far is saved.
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <ButtonLink href="/sign-up?next=/order" size="lg" arrow>
                      Create account
                    </ButtonLink>
                    <ButtonLink href="/sign-in?next=/order" variant="secondary" size="lg">
                      Sign in
                    </ButtonLink>
                  </div>
                </div>
              ) : !state.orderId ? (
                <DraftBootstrap
                  onReady={(orderId, reference) => setState((s) => ({ ...s, orderId, reference }))}
                  state={state}
                  onError={(m) => setError({ message: m })}
                  error={error.message}
                  onFix={() => go(1)}
                />
              ) : (
                <PhotoUploader
                  orderId={state.orderId}
                  max={pkg.photos.max}
                  recommended={pkg.photos.recommended}
                  onCountChange={(n) => setState((s) => (s.photoCount === n ? s : { ...s, photoCount: n }))}
                />
              )}
            </div>
            <div className="mt-12 flex items-center justify-between gap-4">
              <button type="button" className="text-[0.9rem] font-medium hover:text-bronze" onClick={() => go(1)}>
                ← Back
              </button>
              {viewer && state.orderId ? (
                <div className="flex flex-col items-end gap-2">
                  {state.photoCount < pkg.photos.min ? (
                    <p className="text-[0.85rem] text-ash" id="photo-min">
                      Upload at least {pkg.photos.min} photographs to continue.
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => go(3)}
                    disabled={state.photoCount < pkg.photos.min}
                    aria-describedby={state.photoCount < pkg.photos.min ? "photo-min" : undefined}
                    className="group inline-flex h-14 items-center gap-3 border border-ink bg-ink px-8 text-[0.95rem] font-medium text-limestone transition-colors hover:border-bronze hover:bg-bronze disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Continue
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : state.step === 3 && state.orderId ? (
          <StepCreative
            pkg={pkg}
            orderId={state.orderId}
            value={state.creative}
            onBack={() => go(2)}
            onSubmit={saveCreative}
            pending={pending}
            serverError={error.message}
            serverFieldErrors={error.fields}
          />
        ) : state.step === 4 && state.orderId ? (
          <StepReview
            pkg={pkg}
            state={state}
            paymentsEnabled={paymentsEnabled}
            onEdit={go}
            onBack={() => go(3)}
            onSubmit={submit}
            pending={pending}
            serverError={error.message}
            serverFieldErrors={error.fields}
          />
        ) : (
          <div>
            <p className="text-ash">Let&apos;s pick up where you left off.</p>
            <button type="button" className="link-line mt-4" onClick={() => go(2)}>
              Return to photographs
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

/** Creates the server-side draft once a signed-in customer reaches the upload step. */
function DraftBootstrap({
  state,
  onReady,
  onError,
  error,
  onFix,
}: {
  state: WizardState;
  onReady: (orderId: string, reference: string) => void;
  onError: (m: string) => void;
  error?: string;
  onFix: () => void;
}) {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    saveDraftAction({ orderId: null, packageId: state.packageId!, property: state.property }).then((r) => {
      if (r.ok) onReady(r.data!.orderId, r.data!.reference);
      else onError(r.error);
    });
  }, [state, onReady, onError]);
  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-alert" role="alert">
          {error}
        </p>
        <button type="button" className="link-line" onClick={onFix}>
          Review property details
        </button>
      </div>
    );
  }
  return <p className="text-ash">Preparing your order…</p>;
}

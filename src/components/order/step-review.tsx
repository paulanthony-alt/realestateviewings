"use client";

import { useEffect, useState } from "react";
import { listDraftAssetsAction } from "@/app/actions/orders";
import { formatLabels, formatPrice, type DeliveryFormat, type FilmPackage } from "@/config/packages";
import { filmStyles, musicPreferences, turnaroundLabel } from "@/config/production";
import { Button } from "@/components/ui/button";
import { Checkbox, FormStatus } from "@/components/ui/form";
import type { WizardState } from "./types";

export interface Acks {
  rights: boolean;
  aiDisclosure: boolean;
  accuracyReview: boolean;
  portfolioConsent: boolean;
}

export function StepReview({
  pkg,
  state,
  paymentsEnabled,
  onEdit,
  onBack,
  onSubmit,
  pending,
  serverError,
  serverFieldErrors,
}: {
  pkg: FilmPackage;
  state: WizardState;
  paymentsEnabled: boolean;
  onEdit: (step: number) => void;
  onBack: () => void;
  onSubmit: (acks: Acks) => void;
  pending?: boolean;
  serverError?: string;
  serverFieldErrors?: Record<string, string>;
}) {
  const [acks, setAcks] = useState<Acks>({ rights: false, aiDisclosure: false, accuracyReview: false, portfolioConsent: false });
  const [touched, setTouched] = useState(false);
  const [thumbs, setThumbs] = useState<{ id: string; url: string | null; fileName: string }[]>([]);

  useEffect(() => {
    if (!state.orderId) return;
    listDraftAssetsAction(state.orderId).then((r) => {
      if (r.ok) setThumbs(r.data!.assets.map((a) => ({ id: a.id, url: a.url, fileName: a.fileName })));
    });
  }, [state.orderId]);

  const p = state.property;
  const c = state.creative;
  const style = filmStyles.find((s) => s.id === c.style);
  const music = musicPreferences.find((m) => m.id === c.music);
  const tooFew = thumbs.length < pkg.photos.min;
  const ackError = (k: keyof Acks, msg: string) => (touched && !acks[k] ? msg : serverFieldErrors?.[k]);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (!acks.rights || !acks.aiDisclosure || !acks.accuracyReview || tooFew) return;
        onSubmit(acks);
      }}
    >
      <h2 className="font-serif text-title">Review and submit</h2>
      <p className="mt-3 max-w-xl text-ash">Check everything below. You can edit any section before submitting.</p>

      <dl className="mt-10 border-t border-ink">
        <ReviewRow title="Package" onEdit={() => onEdit(0)}>
          <p className="font-serif text-[1.5rem] leading-none">{pkg.name}</p>
          <p className="mt-2 text-ash">
            {pkg.durationLabel} · {pkg.includedRevisionRounds} revision {pkg.includedRevisionRounds === 1 ? "round" : "rounds"}
          </p>
        </ReviewRow>
        <ReviewRow title="Property" onEdit={() => onEdit(1)}>
          <p className="font-medium">{p.title || p.address || p.propertyType}</p>
          <p className="mt-1 text-ash">
            {[p.propertyType, p.address, p.bedrooms && `${p.bedrooms} bed`, p.bathrooms && `${p.bathrooms} bath`, p.squareFeet && `${p.squareFeet} sq ft`, p.listingPrice && `$${p.listingPrice}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {p.highlights ? <p className="mt-2 text-ash">Highlights: {p.highlights}</p> : null}
        </ReviewRow>
        <ReviewRow title="Photographs" onEdit={() => onEdit(2)}>
          <p className={tooFew ? "text-alert" : ""}>
            {thumbs.length} uploaded{tooFew ? ` — at least ${pkg.photos.min} are needed for this package` : ""}
          </p>
          {thumbs.length ? (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Photograph sequence">
              {thumbs.slice(0, 18).map((t) => (
                <li key={t.id} className="h-12 w-[4.5rem] overflow-hidden bg-stone">
                  {t.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.url} alt={t.fileName} className="h-full w-full object-cover" />
                  ) : null}
                </li>
              ))}
              {thumbs.length > 18 ? <li className="label self-center pl-2 text-ash">+{thumbs.length - 18}</li> : null}
            </ul>
          ) : null}
        </ReviewRow>
        <ReviewRow title="Creative" onEdit={() => onEdit(3)}>
          <p className="font-medium">{style?.name}</p>
          <p className="mt-1 text-ash">
            {c.formats.map((f) => formatLabels[f as DeliveryFormat]).join(" + ")} · {music?.label}
            {c.includeBranding ? " · Branding included" : ""}
          </p>
        </ReviewRow>
        <ReviewRow title="Estimate">
          <p className="font-serif text-[2rem] leading-none">{formatPrice(pkg.priceCents)}</p>
          <p className="mt-2 text-ash">
            {turnaroundLabel()} once your photographs are confirmed suitable.{" "}
            {paymentsEnabled
              ? "You'll be asked to pay securely after submitting."
              : "Online payment isn't enabled yet — this is a production request and you won't be charged now. We'll confirm details and payment with you before production."}
          </p>
        </ReviewRow>
      </dl>

      <fieldset className="mt-10 space-y-5 border-t border-ink/15 pt-8">
        <legend className="label mb-5 text-ash">Confirmations</legend>
        <Checkbox
          id="rights"
          checked={acks.rights}
          onChange={(e) => setAcks({ ...acks, rights: e.target.checked })}
          label="I own or am authorised to use these photographs and any branding for video production."
          description="Usually through your agreement with the photographer and brokerage."
          error={ackError("rights", "Please confirm you have permission to use these photographs.")}
        />
        <Checkbox
          id="aiDisclosure"
          checked={acks.aiDisclosure}
          onChange={(e) => setAcks({ ...acks, aiDisclosure: e.target.checked })}
          label="I understand AI-assisted motion may be used to create camera movement from my photographs."
          error={ackError("aiDisclosure", "Please acknowledge that AI-assisted motion may be used.")}
        />
        <Checkbox
          id="accuracyReview"
          checked={acks.accuracyReview}
          onChange={(e) => setAcks({ ...acks, accuracyReview: e.target.checked })}
          label="I'll review the finished film for accurate representation of the property before publishing it."
          error={ackError("accuracyReview", "Please confirm you will review the film before publishing it.")}
        />
        <Checkbox
          id="portfolioConsent"
          checked={acks.portfolioConsent}
          onChange={(e) => setAcks({ ...acks, portfolioConsent: e.target.checked })}
          label="Estate Studio may feature this film in its portfolio (optional)."
          description="Off by default. Declining doesn't affect your order."
        />
      </fieldset>

      <div className="mt-8">
        <FormStatus error={serverError} />
      </div>
      <div className="mt-10 flex flex-col-reverse items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <Button type="button" variant="quiet" onClick={onBack}>
          ← Back
        </Button>
        <Button type="submit" size="lg" arrow pending={pending} disabled={tooFew}>
          {paymentsEnabled ? "Submit and continue to payment" : "Submit production request"}
        </Button>
      </div>
    </form>
  );
}

function ReviewRow({ title, onEdit, children }: { title: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-b border-ink/15 py-6 sm:grid-cols-[10rem_1fr_auto] sm:gap-6">
      <dt className="label pt-1 text-ash">{title}</dt>
      <dd>{children}</dd>
      {onEdit ? (
        <dd>
          <button type="button" onClick={onEdit} className="link-line text-[0.9rem]">
            Edit<span className="sr-only"> {title.toLowerCase()}</span>
          </button>
        </dd>
      ) : (
        <dd />
      )}
    </div>
  );
}

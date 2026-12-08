"use client";

import { useState } from "react";
import { formatLabels, type DeliveryFormat, type FilmPackage } from "@/config/packages";
import { filmStyles, musicPreferences } from "@/config/production";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, FormStatus, Select, TextArea, TextInput } from "@/components/ui/form";
import { PhotoUploader } from "./photo-uploader";
import type { CreativeDraft } from "./types";

export function StepCreative({
  pkg,
  orderId,
  value,
  onBack,
  onSubmit,
  pending,
  serverError,
  serverFieldErrors,
}: {
  pkg: FilmPackage;
  orderId: string;
  value: CreativeDraft;
  onBack: () => void;
  onSubmit: (v: CreativeDraft) => void;
  pending?: boolean;
  serverError?: string;
  serverFieldErrors?: Record<string, string>;
}) {
  const [v, setV] = useState<CreativeDraft>(() => ({
    ...value,
    formats: value.formats.length ? value.formats.filter((f) => pkg.formats.includes(f as DeliveryFormat)) : [...pkg.formats],
  }));
  const [touched, setTouched] = useState(false);
  const brandingAvailable = pkg.branding !== "none";
  const allFormats: DeliveryFormat[] = ["landscape", "vertical", "square"];

  const styleError = touched && !v.style ? "Choose a style." : serverFieldErrors?.style;
  const formatError = touched && !v.formats.length ? "Choose at least one format." : serverFieldErrors?.formats;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (!v.style || !v.formats.length) return;
        onSubmit(v);
      }}
    >
      <h2 className="font-serif text-title">Creative direction</h2>
      <p className="mt-3 max-w-xl text-ash">
        Style shapes the edit — pacing, colour, typography and music. It never changes the property itself.
      </p>

      <fieldset className="mt-10" aria-describedby={styleError ? "style-error" : undefined}>
        <legend className="label text-ash">Style</legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {filmStyles.map((s) => {
            const checked = v.style === s.id;
            return (
              <label
                key={s.id}
                className={`relative flex cursor-pointer flex-col border p-5 pl-12 transition-colors ${checked ? "border-ink bg-paper" : "border-ink/20 hover:border-ink/50"}`}
              >
                <input
                  type="radio"
                  name="style"
                  value={s.id}
                  checked={checked}
                  onChange={() => setV({ ...v, style: s.id })}
                  className="absolute left-4 top-[1.4rem] h-5 w-5 cursor-pointer appearance-none rounded-full border border-ink/50 checked:border-[6px] checked:border-ink"
                />
                <span className="font-serif text-[1.35rem] leading-tight">{s.name}</span>
                <span className="mt-1.5 text-[0.9rem] leading-snug text-ash">{s.description}</span>
                <span className="label mt-3 text-ash">Pacing · {s.pacing}</span>
              </label>
            );
          })}
        </div>
        {styleError ? (
          <p id="style-error" role="alert" className="mt-2 text-[0.85rem] text-alert">
            {styleError}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="mt-10">
        <legend className="label text-ash">Delivery formats</legend>
        <div className="mt-4 space-y-4">
          {allFormats.map((f) => {
            const included = pkg.formats.includes(f);
            return (
              <Checkbox
                key={f}
                id={`format-${f}`}
                checked={v.formats.includes(f)}
                disabled={!included}
                onChange={(e) =>
                  setV({ ...v, formats: e.target.checked ? [...v.formats, f] : v.formats.filter((x) => x !== f) })
                }
                label={formatLabels[f]}
                description={included ? "Included in your package." : "Not included — mention it in your notes and we'll quote."}
              />
            );
          })}
        </div>
        {formatError ? (
          <p role="alert" className="mt-2 text-[0.85rem] text-alert">
            {formatError}
          </p>
        ) : null}
      </fieldset>

      <div className="mt-10 max-w-md">
        <Field id="music" label="Music">
          <Select id="music" value={v.music} onChange={(e) => setV({ ...v, music: e.target.value })}>
            {musicPreferences.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <fieldset className="mt-10 border-t border-ink/15 pt-8">
        <legend className="sr-only">Branding</legend>
        {brandingAvailable ? (
          <>
            <Checkbox
              id="includeBranding"
              checked={v.includeBranding}
              onChange={(e) => setV({ ...v, includeBranding: e.target.checked })}
              label="Include my branding"
              description="Agent or brokerage details on the closing frame. Only send marks you're authorised to use."
            />
            {v.includeBranding ? (
              <div className="mt-8 grid gap-6 md:grid-cols-2">
                <Field id="agentName" label="Agent name" optional error={serverFieldErrors?.["branding.agentName"]}>
                  <TextInput id="agentName" value={v.branding.agentName} onChange={(e) => setV({ ...v, branding: { ...v.branding, agentName: e.target.value } })} />
                </Field>
                <Field id="brokerageName" label="Brokerage" optional>
                  <TextInput id="brokerageName" value={v.branding.brokerageName} onChange={(e) => setV({ ...v, branding: { ...v.branding, brokerageName: e.target.value } })} />
                </Field>
                <Field id="contactLine" label="Contact line" optional hint="e.g. a phone number or website" className="md:col-span-2">
                  <TextInput id="contactLine" value={v.branding.contactLine} onChange={(e) => setV({ ...v, branding: { ...v.branding, contactLine: e.target.value } })} />
                </Field>
                <Field id="primaryColor" label="Primary brand colour" optional hint="Hex, e.g. #1C1A17" error={serverFieldErrors?.["branding.primaryColor"]}>
                  <TextInput id="primaryColor" value={v.branding.primaryColor} placeholder="#" onChange={(e) => setV({ ...v, branding: { ...v.branding, primaryColor: e.target.value } })} />
                </Field>
                <Field id="secondaryColor" label="Secondary colour" optional error={serverFieldErrors?.["branding.secondaryColor"]}>
                  <TextInput id="secondaryColor" value={v.branding.secondaryColor} placeholder="#" onChange={(e) => setV({ ...v, branding: { ...v.branding, secondaryColor: e.target.value } })} />
                </Field>
                <div className="md:col-span-2">
                  <p className="mb-3 text-[0.9rem] font-medium">Logo</p>
                  <PhotoUploader orderId={orderId} kind="brand_logo" max={1} label="Choose logo file" />
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-ash">
            Branding isn&apos;t included in the {pkg.name}. A property title card is available — add the title in the
            property step.
          </p>
        )}
      </fieldset>

      <div className="mt-10">
        <Field id="notes" label="Anything else about the edit?" optional>
          <TextArea id="notes" rows={3} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} />
        </Field>
      </div>

      <div className="mt-8">
        <FormStatus error={serverError} />
      </div>
      <div className="mt-10 flex items-center justify-between gap-4">
        <Button type="button" variant="quiet" onClick={onBack}>
          ← Back
        </Button>
        <Button type="submit" size="lg" arrow pending={pending}>
          Review order
        </Button>
      </div>
    </form>
  );
}

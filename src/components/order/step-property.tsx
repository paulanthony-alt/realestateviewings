"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { propertyTypes } from "@/config/production";
import { propertySchema, type PropertyInput } from "@/lib/domain/schemas";
import { Button } from "@/components/ui/button";
import { describedBy, Field, FormStatus, Select, TextArea, TextInput } from "@/components/ui/form";
import type { PropertyDraft } from "./types";

export function StepProperty({
  value,
  onBack,
  onSubmit,
  serverError,
  serverFieldErrors,
  pending,
}: {
  value: PropertyDraft;
  onBack: () => void;
  onSubmit: (v: PropertyDraft) => void;
  serverError?: string;
  serverFieldErrors?: Record<string, string>;
  pending?: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PropertyInput>({
    resolver: zodResolver(propertySchema) as never,
    defaultValues: value as PropertyInput,
    mode: "onBlur",
  });

  const err = (k: keyof PropertyDraft) => (errors[k]?.message as string | undefined) ?? serverFieldErrors?.[k];

  return (
    <form
      noValidate
      onSubmit={handleSubmit((_, e) => {
        const fd = new FormData(e?.target as HTMLFormElement);
        const out = Object.fromEntries(Object.keys(value).map((k) => [k, String(fd.get(k) ?? "")])) as unknown as PropertyDraft;
        onSubmit(out);
      })}
    >
      <h2 className="font-serif text-title">About the property</h2>
      <p className="mt-3 max-w-xl text-ash">
        Share only what you&apos;re happy to appear in the film or guide the edit. An address is optional — we never need
        to visit.
      </p>

      <div className="mt-10 grid gap-7 md:grid-cols-2">
        <Field id="title" label="Listing or project title" optional hint="Shown on the title card if you choose one." error={err("title")}>
          <TextInput id="title" {...register("title")} invalid={!!err("title")} aria-describedby={describedBy("title", { hint: 1, error: err("title") })} />
        </Field>
        <Field id="propertyType" label="Property type" error={err("propertyType")}>
          <Select id="propertyType" {...register("propertyType")} invalid={!!err("propertyType")} aria-describedby={describedBy("propertyType", { error: err("propertyType") })}>
            <option value="">Select…</option>
            {propertyTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="address" label="Property address" optional error={err("address")} className="md:col-span-2">
          <TextInput id="address" autoComplete="street-address" {...register("address")} invalid={!!err("address")} />
        </Field>
        <Field id="listingPrice" label="Listing price (USD)" optional error={err("listingPrice")}>
          <TextInput id="listingPrice" inputMode="decimal" placeholder="e.g. 1,250,000" {...register("listingPrice")} invalid={!!err("listingPrice")} aria-describedby={describedBy("listingPrice", { error: err("listingPrice") })} />
        </Field>
        <Field id="squareFeet" label="Square footage" optional error={err("squareFeet")}>
          <TextInput id="squareFeet" inputMode="numeric" {...register("squareFeet")} invalid={!!err("squareFeet")} aria-describedby={describedBy("squareFeet", { error: err("squareFeet") })} />
        </Field>
        <Field id="bedrooms" label="Bedrooms" optional error={err("bedrooms")}>
          <TextInput id="bedrooms" inputMode="numeric" {...register("bedrooms")} invalid={!!err("bedrooms")} aria-describedby={describedBy("bedrooms", { error: err("bedrooms") })} />
        </Field>
        <Field id="bathrooms" label="Bathrooms" optional error={err("bathrooms")}>
          <TextInput id="bathrooms" inputMode="decimal" placeholder="e.g. 2.5" {...register("bathrooms")} invalid={!!err("bathrooms")} aria-describedby={describedBy("bathrooms", { error: err("bathrooms") })} />
        </Field>
        <Field
          id="highlights"
          label="Features to highlight"
          optional
          hint="For example: the view from the terrace, the kitchen island, original timber floors."
          error={err("highlights")}
          className="md:col-span-2"
        >
          <TextArea id="highlights" rows={3} {...register("highlights")} invalid={!!err("highlights")} aria-describedby={describedBy("highlights", { hint: 1, error: err("highlights") })} />
        </Field>
        <Field
          id="listingUrl"
          label="Listing URL"
          optional
          hint="Stored for reference only — we don't copy images or text from listing websites."
          error={err("listingUrl")}
          className="md:col-span-2"
        >
          <TextInput id="listingUrl" type="url" inputMode="url" placeholder="https://" {...register("listingUrl")} invalid={!!err("listingUrl")} aria-describedby={describedBy("listingUrl", { hint: 1, error: err("listingUrl") })} />
        </Field>
        <Field id="instructions" label="Production instructions" optional hint="Anything we should know — rooms to leave out, deadlines, virtual staging in your photos." error={err("instructions")} className="md:col-span-2">
          <TextArea id="instructions" rows={4} {...register("instructions")} invalid={!!err("instructions")} aria-describedby={describedBy("instructions", { hint: 1, error: err("instructions") })} />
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
          Continue
        </Button>
      </div>
    </form>
  );
}

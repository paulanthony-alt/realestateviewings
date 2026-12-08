"use client";

import { formatPrice, packages, type PackageId } from "@/config/packages";
import { Button } from "@/components/ui/button";

export function StepPackage({
  value,
  onChange,
  onNext,
}: {
  value: PackageId | null;
  onChange: (id: PackageId) => void;
  onNext: () => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value) onNext();
      }}
    >
      <fieldset>
        <legend className="font-serif text-title">Choose a package</legend>
        <p className="mt-3 max-w-xl text-ash">
          You can change this until you submit. Every package includes editing, colour, licensed music and quality
          review.
        </p>
        <div className="mt-8 border-t border-ink/15">
          {packages.map((p) => {
            const checked = value === p.id;
            return (
              <label
                key={p.id}
                className={`relative flex cursor-pointer flex-col gap-4 border-b border-ink/15 py-6 pl-12 pr-2 transition-colors sm:flex-row sm:items-start sm:justify-between ${checked ? "bg-paper" : "hover:bg-paper/60"}`}
              >
                <input
                  type="radio"
                  name="package"
                  value={p.id}
                  checked={checked}
                  onChange={() => onChange(p.id)}
                  className="absolute left-3 top-7 h-5 w-5 cursor-pointer appearance-none rounded-full border border-ink/50 checked:border-[6px] checked:border-ink"
                />
                <span className="max-w-lg">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-serif text-[1.7rem] leading-none">{p.name}</span>
                    {p.recommended ? <span className="label text-bronze">Studio recommendation</span> : null}
                  </span>
                  <span className="mt-2 block text-ash">{p.summary}</span>
                  <span className="label mt-3 block text-ash">
                    {p.durationLabel} · {p.formats.length > 1 ? "Landscape + vertical" : "Landscape"} ·{" "}
                    {p.includedRevisionRounds} revision {p.includedRevisionRounds === 1 ? "round" : "rounds"} ·{" "}
                    {p.photos.min}–{p.photos.max} photos
                  </span>
                </span>
                <span className="font-serif text-[2rem] leading-none sm:text-right">{formatPrice(p.priceCents)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-10 flex justify-end">
        <Button type="submit" size="lg" arrow disabled={!value}>
          Continue
        </Button>
      </div>
    </form>
  );
}

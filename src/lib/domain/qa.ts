/** Internal quality-assurance checklist, completed before any preview is published. */
export const QA_ITEMS = [
  { key: "property_accuracy", label: "Property accuracy", hint: "No added, enlarged or removed rooms, fixtures or features." },
  { key: "architectural_consistency", label: "Architectural consistency", hint: "Lines, openings and geometry stay stable through motion." },
  { key: "listing_features", label: "Key listing features preserved", hint: "Features the customer asked to highlight appear clearly." },
  { key: "visual_artifacts", label: "No visual artifacts", hint: "No warping, flicker, smearing or hallucinated detail." },
  { key: "branding", label: "Branding accuracy", hint: "Names, logo, colours and contact details match the brief." },
  { key: "music_licence", label: "Music licence recorded", hint: "Track, source and licence reference stored in the plan." },
  { key: "typography", label: "Typography", hint: "Spelling, hierarchy, safe areas and timing." },
  { key: "aspect_ratio", label: "Aspect ratio", hint: "Each format composed for its own frame." },
  { key: "output_resolution", label: "Output resolution and encoding", hint: "Resolution, bitrate and codec meet delivery spec." },
] as const;

export type QaKey = (typeof QA_ITEMS)[number]["key"];

export type QaState = Partial<Record<QaKey, { checked: boolean; by: string; at: string }>>;

export function qaComplete(state: QaState | null | undefined): boolean {
  if (!state) return false;
  return QA_ITEMS.every((i) => state[i.key]?.checked);
}

export const CAMERA_MOVES = [
  "Slow push-in",
  "Slow pull-out",
  "Lateral drift left",
  "Lateral drift right",
  "Gentle rise",
  "Parallax reveal",
  "Static hold",
] as const;

import type { StaticImageData } from "next/image";
import mesaTwilight from "@/assets/stills/mesa-twilight.jpg";
import mesaGolden from "@/assets/stills/mesa-golden.jpg";
import mesaLiving from "@/assets/stills/mesa-living.jpg";
import mesaPool from "@/assets/stills/mesa-pool.jpg";
import type { StyleId } from "@/config/production";

/**
 * Portfolio entries.
 *
 * `classification` is mandatory and drives the labels shown on every card and
 * viewing page. "demonstration" entries must never be described as client
 * work. A "client" entry may only be added with the customer's written
 * permission (see docs/OPERATIONS.md → Publishing client work).
 */
export type Classification = "demonstration" | "client";

export interface PortfolioFilm {
  slug: string;
  title: string;
  classification: Classification;
  /** Plain statement of where the source imagery came from. Always shown. */
  provenance: string;
  category: string;
  style: StyleId;
  styleLabel: string;
  durationSeconds: number;
  aspect: "16:9" | "9:16";
  poster: StaticImageData;
  /** Local file under /public or an approved external playback URL. */
  videoSrc: string;
  description: string;
  /** Optional authorised property facts. Never invent these. */
  propertyFacts?: { label: string; value: string }[];
  featured?: boolean;
}

const MESA_PROVENANCE =
  "Studio-rendered demonstration. The Mesa House is a fictional residence modelled and rendered by Estate Studio to demonstrate our editing; it is not a real property or a client project. Its motion is simple camera moves over rendered stills — no AI generation was used. Shown silent — client films include licensed music.";

export const portfolio: PortfolioFilm[] = [
  {
    slug: "mesa-house-signature",
    title: "The Mesa House",
    classification: "demonstration",
    provenance: MESA_PROVENANCE,
    category: "Contemporary residence",
    style: "modern-architectural",
    styleLabel: "Modern Architectural",
    durationSeconds: 29,
    aspect: "16:9",
    poster: mesaGolden,
    videoSrc: "/media/films/mesa-signature-landscape.mp4",
    description:
      "A Signature-length cut built from seven still images: an establishing exterior at golden hour, the living, kitchen and bedroom spaces, and a closing twilight frame. Motion is restrained — slow push-ins and lateral drifts that follow the lines of the architecture.",
    featured: true,
  },
  {
    slug: "mesa-house-vertical",
    title: "The Mesa House — Vertical",
    classification: "demonstration",
    provenance: MESA_PROVENANCE,
    category: "Contemporary residence",
    style: "contemporary-cinematic",
    styleLabel: "Contemporary Cinematic",
    durationSeconds: 22,
    aspect: "9:16",
    poster: mesaLiving,
    videoSrc: "/media/films/mesa-signature-vertical.mp4",
    description:
      "The same source images recomposed for vertical placements. Each frame is re-framed for a 9:16 screen rather than simply cropped from the landscape edit, keeping the key features of every room in view.",
  },
  {
    slug: "mesa-house-twilight",
    title: "The Mesa House at Twilight",
    classification: "demonstration",
    provenance: MESA_PROVENANCE,
    category: "Contemporary residence",
    style: "luxury-editorial",
    styleLabel: "Luxury Editorial",
    durationSeconds: 21,
    aspect: "16:9",
    poster: mesaTwilight,
    videoSrc: "/media/films/mesa-essential-twilight.mp4",
    description:
      "An Essential-length film paced for a listing page: fewer scenes, longer holds and a quiet title card. Evening exterior photographs are often the strongest opening and closing images available for a property.",
  },
];

export const heroFilm = {
  src: "/media/films/hero-loop.mp4",
  poster: mesaGolden,
  caption: "Demonstration — The Mesa House, a studio-rendered fictional residence",
};

export const stillToMotion = {
  still: mesaPool,
  clip: "/media/films/still-to-motion.mp4",
};

export function getFilm(slug: string) {
  return portfolio.find((f) => f.slug === slug);
}

export function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

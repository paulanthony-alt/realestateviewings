"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";

interface FilmPlayerProps {
  src: string;
  poster: StaticImageData | string;
  title: string;
  aspect?: "16:9" | "9:16";
  durationLabel?: string;
  sizes?: string;
  preloadPoster?: boolean;
  className?: string;
}

/**
 * Click-to-play film. Nothing but the poster is downloaded until the viewer
 * asks for the film; playback then uses native, keyboard-accessible controls.
 * Audio never starts on its own.
 */
export function FilmPlayer({
  src,
  poster,
  title,
  aspect = "16:9",
  durationLabel,
  sizes = "100vw",
  preloadPoster,
  className = "",
}: FilmPlayerProps) {
  const [active, setActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const posterSrc = typeof poster === "string" ? poster : poster.src;

  return (
    <div
      className={`relative overflow-hidden bg-night ${aspect === "9:16" ? "aspect-[9/16]" : "aspect-video"} ${className}`}
    >
      {active ? (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full bg-night object-contain"
          src={src}
          poster={posterSrc}
          controls
          autoPlay
          playsInline
          preload="auto"
          aria-label={title}
          onLoadedData={() => videoRef.current?.focus()}
        />
      ) : (
        <button
          type="button"
          onClick={() => setActive(true)}
          className="group absolute inset-0 block h-full w-full text-left text-mist"
        >
          <Image
            src={poster}
            alt=""
            fill
            sizes={sizes}
            preload={preloadPoster}
            className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-film)] group-hover:scale-[1.025]"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-night/70 via-night/0 to-night/0" aria-hidden="true" />
          <span className="absolute bottom-0 left-0 flex items-center gap-4 p-5 sm:p-7">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-mist/70 backdrop-blur-[2px] transition-colors duration-300 group-hover:bg-mist group-hover:text-night"
            >
              <svg viewBox="0 0 12 14" className="ml-0.5 h-3.5 w-3" fill="currentColor">
                <path d="M0 0l12 7-12 7z" />
              </svg>
            </span>
            <span className="flex flex-col">
              <span className="label">Play film</span>
              {durationLabel ? <span className="label text-mist/75">{durationLabel}</span> : null}
            </span>
            <span className="sr-only">: {title}</span>
          </span>
        </button>
      )}
    </div>
  );
}

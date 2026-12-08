"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";

interface AmbientVideoProps {
  src: string;
  poster: StaticImageData;
  /** Visible label for the pause control, e.g. "Pause background film". */
  label: string;
  className?: string;
  controlClassName?: string;
}

/**
 * Muted, looping background film. It never plays sound, starts only when the
 * viewer has not asked for reduced motion or data saving, and always offers a
 * visible pause control (WCAG 2.2.2).
 */
export function AmbientVideo({ src, poster, label, className = "", controlClassName = "" }: AmbientVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduce || saveData) return;
    setAllowed(true);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!allowed || !v) return;
    v.play().then(
      () => setPlaying(true),
      () => setPlaying(false),
    );
  }, [allowed]);

  function toggle() {
    const v = ref.current;
    if (!v) {
      setAllowed(true);
      return;
    }
    if (v.paused) {
      v.play().then(() => setPlaying(true), () => setPlaying(false));
    } else {
      v.pause();
      setPlaying(false);
    }
  }

  return (
    <>
      <div className={`absolute inset-0 ${className}`} aria-hidden="true">
        <Image src={poster} alt="" fill preload sizes="100vw" className="object-cover" />
        {allowed ? (
          <video
            ref={ref}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${playing ? "opacity-100" : "opacity-0"}`}
            src={src}
            muted
            loop
            playsInline
            preload="auto"
            tabIndex={-1}
          />
        ) : null}
      </div>
      <button
        type="button"
        onClick={toggle}
        className={`label inline-flex items-center gap-2.5 text-mist/85 hover:text-mist ${controlClassName}`}
        aria-pressed={!playing}
      >
        <span aria-hidden="true" className="inline-flex h-3 w-3 items-center justify-center">
          {playing ? (
            <svg viewBox="0 0 10 12" className="h-3 w-2.5" fill="currentColor">
              <path d="M0 0h3v12H0zM7 0h3v12H7z" />
            </svg>
          ) : (
            <svg viewBox="0 0 10 12" className="h-3 w-2.5" fill="currentColor">
              <path d="M0 0l10 6-10 6z" />
            </svg>
          )}
        </span>
        {playing ? `Pause ${label}` : `Play ${label}`}
      </button>
    </>
  );
}

import Link from "next/link";

/** Typographic wordmark — no logo artwork is implied or invented. */
export function Wordmark({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      aria-label="Estate Studio — home"
      className={`inline-flex items-baseline gap-[0.35em] leading-none ${tone === "light" ? "text-mist" : "text-ink"} ${className}`}
    >
      <span className="font-serif text-[1.6rem] tracking-[-0.01em]">Estate</span>
      <span className="label text-[0.62rem] tracking-[0.32em] translate-y-[-0.1em]">Studio</span>
    </Link>
  );
}

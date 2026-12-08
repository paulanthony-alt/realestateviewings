import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "light" | "ghost-light" | "quiet";
type Size = "md" | "lg" | "sm";

const base =
  "group inline-flex items-center justify-center gap-3 font-medium tracking-[0.01em] transition-[background-color,color,border-color] duration-300 ease-[var(--ease-film)] disabled:cursor-not-allowed disabled:opacity-45 select-none";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-limestone hover:bg-bronze border border-ink hover:border-bronze",
  secondary: "border border-ink/80 text-ink hover:bg-ink hover:text-limestone",
  light: "bg-mist text-night hover:bg-white border border-mist",
  "ghost-light": "border border-mist/50 text-mist hover:border-mist hover:bg-mist hover:text-night",
  quiet: "text-ink hover:text-bronze px-0!",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.8rem]",
  md: "h-12 px-6 text-[0.9rem]",
  lg: "h-14 px-8 text-[0.95rem]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 12"
      className={`h-3 w-6 shrink-0 transition-transform duration-300 ease-[var(--ease-film)] group-hover:translate-x-1 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <path d="M0 6h22M17 1l5 5-5 5" />
    </svg>
  );
}

interface ButtonLinkProps extends Omit<ComponentProps<typeof Link>, "className"> {
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({ variant = "primary", size = "md", arrow, className = "", children, ...props }: ButtonLinkProps) {
  return (
    <Link {...props} className={buttonClass(variant, size, className)}>
      <span>{children}</span>
      {arrow ? <Arrow /> : null}
    </Link>
  );
}

interface ButtonProps extends ComponentProps<"button"> {
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
  pending?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  arrow,
  pending,
  className = "",
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={buttonClass(variant, size, className)}
    >
      <span>{pending ? "Please wait…" : children}</span>
      {arrow && !pending ? <Arrow /> : null}
    </button>
  );
}

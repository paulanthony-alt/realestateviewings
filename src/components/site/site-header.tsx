"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Wordmark } from "./wordmark";
import { buttonClass } from "@/components/ui/button";

const nav = [
  { href: "/work", label: "Work" },
  { href: "/process", label: "Process" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];

/** Routes that open on a dark, full-bleed section and start with a transparent header. */
function isOverlayRoute(pathname: string) {
  return pathname === "/" || pathname === "/work" || pathname.startsWith("/work/");
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close the menu whenever the route changes (state survives navigation via <Activity>).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = panelRef.current?.querySelector<HTMLElement>("a,button");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(panelRef.current.querySelectorAll<HTMLElement>("a,button"));
        const all = [toggleRef.current!, ...focusables];
        const idx = all.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && idx <= 0) {
          e.preventDefault();
          all[all.length - 1].focus();
        } else if (!e.shiftKey && idx === all.length - 1) {
          e.preventDefault();
          all[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const overlay = isOverlayRoute(pathname) && !scrolled && !open;
  const dark = overlay || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,color] duration-500 ease-[var(--ease-film)] ${
        open
          ? "bg-night text-mist border-b border-transparent"
          : overlay
            ? "bg-transparent text-mist border-b border-transparent"
            : "bg-limestone/95 backdrop-blur-[6px] text-ink border-b border-ink/10"
      }`}
    >
      <div className={`frame flex h-[4.5rem] items-center justify-between gap-6 ${dark ? "on-dark" : ""}`}>
        <Wordmark tone={dark ? "light" : "dark"} />

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-9 text-[0.9rem]">
            {nav.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className="link-line">
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-5">
          <Link href="/sign-in" className="link-line hidden text-[0.9rem] md:inline">
            Sign in
          </Link>
          <Link
            href="/order"
            className={buttonClass(dark ? "ghost-light" : "primary", "sm", "hidden sm:inline-flex")}
          >
            Order a Video
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="-mr-2 inline-flex h-11 w-11 items-center justify-center md:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span aria-hidden="true" className="relative block h-3 w-6">
              <span
                className={`absolute left-0 top-0 h-px w-6 bg-current transition-transform duration-300 ${open ? "translate-y-1.5 rotate-45" : ""}`}
              />
              <span
                className={`absolute bottom-0 left-0 h-px w-6 bg-current transition-transform duration-300 ${open ? "-translate-y-1.5 -rotate-45" : ""}`}
              />
            </span>
          </button>
        </div>
      </div>

      <div
        id={menuId}
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        hidden={!open}
        className="on-dark fixed inset-x-0 bottom-0 top-[4.5rem] overflow-y-auto bg-night text-mist md:hidden"
      >
        <nav aria-label="Mobile" className="frame flex min-h-full flex-col pb-10 pt-8">
          <ul className="border-t border-night-line">
            {[...nav, { href: "/faq", label: "Questions" }, { href: "/about", label: "About" }].map((item) => (
              <li key={item.href} className="border-b border-night-line">
                <Link
                  href={item.href}
                  className="flex items-baseline justify-between py-4 font-serif text-[2.1rem] leading-none"
                  aria-current={pathname === item.href ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col gap-3 pt-10">
            <Link href="/order" className={buttonClass("light", "lg", "w-full")}>
              Order a Video
            </Link>
            <Link href="/sign-in" className={buttonClass("ghost-light", "lg", "w-full")}>
              Sign in
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}

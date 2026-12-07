"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function PublicHeader({
  actions,
  nav,
  homeHref,
  subtitle,
}: {
  actions?: ReactNode;
  nav?: ReactNode;
  homeHref: string;
  subtitle: string;
}) {
  const [menuOuvert, setMenuOuvert] = useState(false);

  return (
    <header
      className="sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur-md"
      onKeyDown={(event) => {
        if (event.key === "Escape") setMenuOuvert(false);
      }}
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link href={homeHref} className="flex shrink-0 items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-primary font-extrabold text-accent">
            VT
          </span>
          <span className="leading-tight">
            <span className="block font-bold text-primary">Ville de Toamasina</span>
            <span className="block text-xs text-text-muted">{subtitle}</span>
          </span>
        </Link>

        {nav && <nav className="hidden flex-1 items-center justify-center gap-8 md:flex">{nav}</nav>}

        <div className="flex shrink-0 items-center gap-4">
          <ThemeToggle />

          {actions && (
            <div
              className="hidden items-center gap-4 md:flex"
              onClick={() => setMenuOuvert(false)}
            >
              {actions}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOuvert((ouvert) => !ouvert)}
            className="icon-btn inline-flex md:!hidden"
            aria-label={menuOuvert ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={menuOuvert}
            aria-controls="portail-public-mobile-menu"
          >
            {menuOuvert ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {menuOuvert && (
        <div
          id="portail-public-mobile-menu"
          className="dropdown-menu absolute inset-x-4 top-full z-50 mt-2 flex flex-col gap-3 md:hidden"
        >
          {nav && (
            <nav className="flex flex-col gap-1" onClick={() => setMenuOuvert(false)}>
              {nav}
            </nav>
          )}
          {actions && (
            <div
              className="flex flex-col gap-2 border-t border-border pt-3"
              onClick={() => setMenuOuvert(false)}
            >
              {actions}
            </div>
          )}
        </div>
      )}
    </header>
  );
}

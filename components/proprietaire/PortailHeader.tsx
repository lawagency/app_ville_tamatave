import Link from "next/link";
import type { ReactNode } from "react";
import { PORTAIL_PROPRIETAIRE, type Portail } from "@/components/portail/portails";
import ThemeToggle from "@/components/ThemeToggle";

/** En-tête partagé des plateformes publiques : marque à gauche, navigation optionnelle, actions à droite. */
export default function PortailHeader({
  actions,
  nav,
  portail = PORTAIL_PROPRIETAIRE,
  homeHref,
  subtitle,
}: {
  actions?: ReactNode;
  nav?: ReactNode;
  portail?: Portail;
  homeHref?: string;
  subtitle?: string;
}) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href={homeHref ?? portail.base} className="flex shrink-0 items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-primary font-extrabold text-accent">
            VT
          </span>
          <span className="leading-tight">
            <span className="block font-bold text-primary">Ville de Toamasina</span>
            <span className="block text-xs text-text-muted">{subtitle ?? portail.libelle}</span>
          </span>
        </Link>
        {nav && <nav className="hidden items-center gap-1 md:flex">{nav}</nav>}
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          {actions}
        </div>
      </div>
    </header>
  );
}

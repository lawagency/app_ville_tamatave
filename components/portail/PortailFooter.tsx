"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function PortailFooter() {
  const [annee, setAnnee] = useState(2025);

  useEffect(() => {
    setAnnee(new Date().getFullYear());
  }, []);

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-semibold text-text-main">Commune Urbaine de Toamasina</p>
          <p className="text-xs">
            Direction des Transports Urbains · Hôtel de Ville, Toamasina 501 · Tél. +261 20 53 321 00
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <Link href="/recherche" className="hover:text-primary">
            Recherche véhicule
          </Link>
          <Link href="/login" className="hover:text-primary">
            Connexion portail
          </Link>
          <span>© {annee} Ville de Toamasina — Mentions légales</span>
        </div>
      </div>
    </footer>
  );
}

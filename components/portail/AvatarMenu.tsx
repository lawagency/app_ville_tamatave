"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui";

type Props = {
  nom: string;
  identifiant: string;
  photo: string | null;
  profilHref: string;
  onLogout: () => void;
};

/** Avatar de la barre du haut : un clic ouvre le menu du compte. */
export default function AvatarMenu({ nom, identifiant, photo, profilHref, onLogout }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex rounded-full"
        aria-label="Menu du compte"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar label={nom} photo={photo} />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="menu"
            className="dropdown-menu absolute right-0 top-full z-50 mt-2 w-64"
          >
            <div className="flex items-center gap-3 border-b border-border px-2 pb-3">
              <Avatar label={nom} photo={photo} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-text-main">{nom}</p>
                <p className="truncate text-xs text-text-muted">{identifiant}</p>
              </div>
            </div>
            <div className="pt-2">
              <Link
                href={profilHref}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="search-result text-text-main"
              >
                <UserRound className="size-4" />
                Mon profil
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className="search-result text-danger"
              >
                <LogOut className="size-4" />
                Se déconnecter
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

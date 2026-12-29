"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, QrCode, Search, UserRound } from "lucide-react";
import QrScannerModal from "@/components/portail/QrScannerModal";
import { useAuthStore } from "@/stores";

const subscribePortal = () => () => {};
const getPortalSnapshot = () => document.body;
const getPortalServerSnapshot = () => null;

function profilHref(role?: string) {
  if (role === "proprietaire") return "/proprietaire/espace";
  if (role === "chauffeur") return "/chauffeur/espace";
  if (role === "agent_police" || role === "agent_controle_municipal") return "/agent/profil";
  if (role) return "/admin/espaces";
  return "/login";
}

export default function BottomNavigation() {
  const pathname = usePathname();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const [scannerOuvert, setScannerOuvert] = useState(false);
  const portalTarget = useSyncExternalStore(
    subscribePortal,
    getPortalSnapshot,
    getPortalServerSnapshot,
  );
  const fermerScanner = useCallback(() => setScannerOuvert(false), []);

  const profilActif =
    pathname.startsWith("/login") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/proprietaire") ||
    pathname.startsWith("/chauffeur");
  const lienClasses = (actif: boolean) =>
    `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
      actif ? "text-primary" : "text-text-muted"
    }`;

  if (!portalTarget) return null;
  // L'espace agent dispose de sa propre navigation plein écran.
  if (pathname.startsWith("/agent")) return null;

  return createPortal(
    <>
      <nav
        aria-label="Navigation principale mobile"
        className="fixed inset-x-0 bottom-0 z-50 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={lienClasses(pathname === "/")}>
          <House className="size-5" aria-hidden="true" />
          <span>Accueil</span>
        </Link>
        <Link
          href="/recherche"
          aria-current={pathname.startsWith("/recherche") ? "page" : undefined}
          className={lienClasses(pathname.startsWith("/recherche"))}
        >
          <Search className="size-5" aria-hidden="true" />
          <span>Recherche</span>
        </Link>
        <button
          type="button"
          onClick={() => setScannerOuvert(true)}
          className={lienClasses(pathname.startsWith("/scan/"))}
          aria-label="Scanner un QR code"
        >
          <QrCode className="size-5" aria-hidden="true" />
          <span>Scanner</span>
        </button>
        <Link
          href={token && user ? profilHref(user.role) : "/login"}
          aria-current={profilActif ? "page" : undefined}
          className={lienClasses(profilActif)}
        >
          <UserRound className="size-5" aria-hidden="true" />
          <span>{token && user ? "Profil" : "Connexion"}</span>
        </Link>
      </nav>
      <QrScannerModal open={scannerOuvert} onClose={fermerScanner} />
    </>,
    portalTarget,
  );
}

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, RefreshCw, Shield, WifiOff } from "lucide-react";
import PublicHeader from "@/components/portail/PublicHeader";
import PortailFooter from "@/components/portail/PortailFooter";
import Toaster from "@/components/Toaster";
import { useAuthStore, useOfflineStore } from "@/stores";

function espaceParDefaut(role?: string | null) {
  if (role === "proprietaire") return { href: "/proprietaire/espace", label: "Mon espace" };
  if (role === "chauffeur") return { href: "/chauffeur/espace", label: "Mon espace" };
  if (role === "agent_police" || role === "agent_controle_municipal") {
    return { href: "/agent/profil", label: "Espace Agent" };
  }
  if (role) return { href: "/admin/espaces", label: "Espace admin" };
  return null;
}

export default function PortailLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const unite = useAuthStore((s) => s.unite);
  const hydrated = useAuthStore((s) => s.hydrated);

  const online = useOfflineStore((s) => s.online);
  const pendingCount = useOfflineStore((s) => s.pendingCount);
  const syncing = useOfflineStore((s) => s.syncing);
  const isLoginPage = pathname === "/login";
  // L'espace agent possède son propre habillage plein écran : on masque le portail.
  const isAgentPage = pathname.startsWith("/agent");

  useEffect(() => {
    useAuthStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const { setOnline, refreshPending, syncNow } = useOfflineStore.getState();
    setOnline(navigator.onLine);
    void refreshPending();

    const onOnline = () => {
      setOnline(true);
      if (useAuthStore.getState().token) void syncNow();
    };
    const onOffline = () => setOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (hydrated && token && online) {
      void useOfflineStore.getState().syncNow();
    }
  }, [hydrated, token, online]);

  const espace = espaceParDefaut(user?.role);

  const masquerChrome = isLoginPage || isAgentPage;

  return (
    <div className="flex min-h-screen flex-1 flex-col overflow-x-clip bg-background">
      <div className={masquerChrome ? "hidden" : "hidden lg:block"} suppressHydrationWarning>
        <PublicHeader
          homeHref="/"
          subtitle="Portail des Transports Urbains"
          nav={
            <>
              <Link
                href="/"
                className={`inline-flex items-center border-b-2 px-1 py-2 text-sm font-semibold uppercase tracking-wide transition-colors hover:text-primary ${
                  pathname === "/"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-main"
                }`}
              >
                Accueil
              </Link>
              <Link
                href="/recherche"
                className={`inline-flex items-center border-b-2 px-1 py-2 text-sm font-semibold uppercase tracking-wide transition-colors hover:text-primary ${
                  pathname.startsWith("/recherche")
                    ? "border-primary text-primary"
                    : "border-transparent text-text-main"
                }`}
              >
                Recherche
              </Link>
            </>
          }
          actions={
            <div className="flex items-center gap-2">
              {!online && (
                <span className="badge badge-warning inline-flex items-center gap-1">
                  <WifiOff className="size-3.5" />
                  Mode Hors-ligne
                </span>
              )}

              {online && pendingCount > 0 && token && (
                <button
                  type="button"
                  onClick={() => void useOfflineStore.getState().syncNow()}
                  disabled={syncing}
                  className="btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1 text-xs"
                  title="Synchroniser les contrôles en attente"
                >
                  <RefreshCw className={`size-3.5 ${syncing ? "animate-spin" : ""}`} />
                  {pendingCount} en attente
                </button>
              )}

              {hydrated &&
                (token && user ? (
                  <div className="flex items-center gap-2">
                    {unite && (
                      <span className="badge badge-primary hidden items-center gap-1 sm:inline-flex">
                        <Shield className="size-3.5" />
                        {unite.nom}
                      </span>
                    )}
                    {espace && (
                      <Link href={espace.href} className="btn-primary px-6 py-2 text-sm">
                        {espace.label}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => useAuthStore.getState().logout()}
                      className="icon-btn"
                      title="Se déconnecter"
                      aria-label="Se déconnecter"
                    >
                      <LogOut className="size-4" />
                    </button>
                  </div>
                ) : (
                  <Link href="/login" className="btn-primary px-6 py-2 text-sm">
                    Connexion
                  </Link>
                ))}
            </div>
          }
        />
      </div>

      <main
        className={`flex flex-1 flex-col ${masquerChrome ? "min-h-screen pb-0" : "pb-20 lg:pb-0"}`}
        suppressHydrationWarning
      >
        {children}
      </main>
      <div className={masquerChrome ? "hidden" : "hidden lg:block"} suppressHydrationWarning>
        <PortailFooter />
      </div>
      <Toaster />
    </div>
  );
}
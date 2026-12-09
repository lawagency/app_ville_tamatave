"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Shield, WifiOff } from "lucide-react";
import Toaster from "@/components/Toaster";
import { useAuthStore, useOfflineStore } from "@/stores";

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const online = useOfflineStore((s) => s.online);
  const pendingCount = useOfflineStore((s) => s.pendingCount);
  const syncing = useOfflineStore((s) => s.syncing);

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

  // Rediriger si non connecté
  if (!hydrated || !token) return null;

  const isProfil = pathname === "/agent/profil";
  const isScan = pathname.startsWith("/agent/scan");
  const isControles = pathname.startsWith("/agent/controles");

  const navItems = [
    { href: "/agent/profil", label: "Profil", icon: <Shield className="size-5" />, active: isProfil },
    { href: "/agent/scan", label: "Scan", icon: <Shield className="size-5" />, active: isScan },
    { href: "/agent/controles", label: "Contrôles", icon: <Shield className="size-5" />, active: isControles },
  ];

  return (
    <div className="flex min-h-screen flex-1 flex-col overflow-x-clip bg-background">
      <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center border-b border-border bg-surface px-4">
        <div className="flex items-center gap-2">
          <button className="icon-btn" aria-label="Menu">
            <Shield className="size-5" />
          </button>
          <span className="font-semibold text-text-main">Espace Agent</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {!online && (
            <span className="badge badge-warning inline-flex items-center gap-1">
              <WifiOff className="size-3.5" />
              Hors-ligne
            </span>
          )}
          {online && pendingCount > 0 && token && (
            <button
              type="button"
              onClick={() => void useOfflineStore.getState().syncNow()}
              disabled={syncing}
              className="btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1 text-xs"
              title="Synchroniser"
            >
              {pendingCount} en attente
            </button>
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
      </header>

      <nav className="border-b border-border bg-surface">
        <div className="flex overflow-x-auto space-x-1 px-2 pb-1 scrollbar-hide sm:px-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                item.active
                  ? "border-primary text-primary"
                  : "border-transparent text-text-muted hover:text-text-main hover:bg-surface/50"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      <main className="flex-1 overflow-y-auto bg-background px-4 sm:px-6 py-4">
        {children}
      </main>

      <Toaster />
    </div>
  );
}

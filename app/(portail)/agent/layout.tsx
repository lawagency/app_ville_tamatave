"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Shield, WifiOff } from "lucide-react";
import { useAuthStore, useOfflineStore } from "@/stores";

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const unite = useAuthStore((s) => s.unite);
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

  // Pas de session agent : retour à la connexion.
  useEffect(() => {
    if (hydrated && !token) router.replace("/login");
  }, [hydrated, token, router]);

  if (!hydrated || !token) return null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center gap-3 px-4 sm:px-6">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Shield className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold text-text-main">Espace Agent</p>
            <p className="truncate text-xs text-text-muted">
              {unite?.nom ?? "Contrôle de terrain"}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            {!online && (
              <span className="badge badge-warning inline-flex items-center gap-1">
                <WifiOff className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Hors-ligne</span>
              </span>
            )}
            {online && pendingCount > 0 && (
              <button
                type="button"
                onClick={() => void useOfflineStore.getState().syncNow()}
                disabled={syncing}
                className="btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1 text-xs"
                title="Synchroniser les contrôles en attente"
              >
                {syncing ? "Sync…" : `${pendingCount} en attente`}
              </button>
            )}
            <button
              type="button"
              onClick={() => useAuthStore.getState().logout()}
              className="icon-btn"
              title="Se déconnecter"
              aria-label="Se déconnecter"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}

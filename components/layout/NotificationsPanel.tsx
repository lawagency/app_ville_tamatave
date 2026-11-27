"use client";

import { X } from "lucide-react";
import AlertesNotifications from "@/components/alertes/AlertesNotifications";
import { peutVoir } from "@/lib/espaces";
import { useAlertesStore, useAuthStore, useUiStore } from "@/stores";

export default function NotificationsPanel() {
  const open = useUiStore((s) => s.notificationsOpen);
  const setOpen = useUiStore((s) => s.setNotificationsOpen);
  const user = useAuthStore((s) => s.user);
  const permissionAlertes = user?.role === "proprietaire" || user?.role === "chauffeur"
    ? "mes_alertes"
    : "alertes";
  const voitAlertes = peutVoir(user, permissionAlertes);
  const nonLues = useAlertesStore(
    (s) => s.items.filter((alerte) => alerte.statut === "nouvelle" && !alerte.lu).length,
  );

  return (
    <>
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-slate-950/20 transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed right-0 top-0 z-50 flex h-screen w-80 max-w-full flex-col border-l border-border bg-surface shadow-xl transition-transform duration-200 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
          <div>
            <p className="text-sm font-bold">Alertes et notifications</p>
            <p className="text-xs text-text-muted">{nonLues} non lue{nonLues === 1 ? "" : "s"}</p>
          </div>
          <button onClick={() => setOpen(false)} className="icon-btn" aria-label="Fermer">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {voitAlertes ? (
            <AlertesNotifications />
          ) : (
            <p className="px-5 py-8 text-center text-sm text-text-muted">
              Vous n’avez pas la permission de consulter les alertes.
            </p>
          )}
        </div>
      </aside>
    </>
  );
}

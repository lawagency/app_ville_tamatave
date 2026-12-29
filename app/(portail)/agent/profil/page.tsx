"use client";

import { useEffect, useState } from "react";
import { Car, ClipboardList, Flame, Loader2, WifiOff } from "lucide-react";
import { api, formatDate, formatDateTime } from "@/lib/api";
import { controlesRoutes, vehiculesRoutes } from "@/lib/apiRoutes";
import { useAuthStore, useOfflineStore } from "@/stores";
import type { Controle, Vehicule } from "@/types";

const TABS = [
  { key: "controles", label: "Contrôles aujourd'hui", icon: ClipboardList },
  { key: "volee", label: "Véhicules volés", icon: Flame },
] as const;

type OngletKey = (typeof TABS)[number]["key"];

const RESULTATS: Record<string, { label: string; badge: string }> = {
  autorise: { label: "Autorisé", badge: "badge-success" },
  non_autorise: { label: "Non autorisé", badge: "badge-danger" },
  a_renouveler: { label: "À renouveler", badge: "badge-warning" },
  en_verification: { label: "En vérification", badge: "badge-muted" },
};

export default function AgentProfilPage() {
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const online = useOfflineStore((s) => s.online);

  const [onglet, setOnglet] = useState<OngletKey>("controles");
  const [controles, setControles] = useState<Controle[]>([]);
  const [vehiculesVoles, setVehiculesVoles] = useState<Vehicule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const aujourdHui = new Date().toISOString().slice(0, 10);
  const dateLisible = aujourdHui.split("-").reverse().join("/");

  useEffect(() => {
    let annule = false;
    async function charger() {
      setLoading(true);
      setError(null);
      try {
        const [controlesRes, vehiculesRes] = await Promise.all([
          api(`${controlesRoutes.list}?date_controle=${encodeURIComponent(aujourdHui)}`),
          api(vehiculesRoutes.voles),
        ]);
        if (annule) return;
        setControles(Array.isArray(controlesRes) ? (controlesRes as Controle[]) : []);
        setVehiculesVoles(Array.isArray(vehiculesRes) ? (vehiculesRes as Vehicule[]) : []);
      } catch (e) {
        if (!annule) {
          setError(e instanceof Error ? e.message : "Impossible de charger les données.");
          setControles([]);
          setVehiculesVoles([]);
        }
      } finally {
        if (!annule) setLoading(false);
      }
    }

    void charger();
    return () => {
      annule = true;
    };
  }, [onglet, aujourdHui]);

  if (!hydrated || !token) return null;

  const estVoile = onglet === "volee";
  const items = estVoile ? vehiculesVoles : controles;

  return (
    <>
      <div className="sticky top-16 z-20 border-b border-border bg-surface/95 backdrop-blur-md">
        <div
          role="tablist"
          aria-label="Sections de l'espace agent"
          className="mx-auto grid w-full max-w-4xl grid-cols-2"
        >
          {TABS.map((tab) => {
            const actif = onglet === tab.key;
            const Icon = tab.icon;
            const actifStyle =
              tab.key === "volee"
                ? "border-danger text-danger"
                : "border-primary text-primary";
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={actif}
                onClick={() => setOnglet(tab.key)}
                className={`relative flex items-center justify-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${
                  actif
                    ? actifStyle
                    : "border-transparent text-text-muted hover:bg-background hover:text-text-main"
                }`}
              >
                <Icon
                  className={`size-4 ${tab.key === "volee" ? "text-danger" : ""}`}
                  aria-hidden="true"
                />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6">
        {!online && (
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-md border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-medium text-text-main">
            <WifiOff className="size-3.5 text-accent" aria-hidden="true" />
            Mode hors-ligne — les contrôles seront synchronisés automatiquement.
          </p>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-text-muted">
            <Loader2 className="mb-3 size-7 animate-spin" aria-hidden="true" />
            <p className="text-sm">Chargement…</p>
          </div>
        ) : error ? (
          <div className="card mobile-flat p-4 text-center">
            <p className="alert-error">{error}</p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h1 className="text-lg font-bold text-text-main">
                {estVoile ? "Véhicules signalés volés" : "Contrôles effectués aujourd'hui"}
              </h1>
              <span className="badge badge-primary shrink-0">{dateLisible}</span>
            </div>

            {items.length === 0 ? (
              <div className="card mobile-flat p-8 text-center">
                <p className="text-sm text-text-muted">
                  {estVoile
                    ? "Aucun véhicule volé signalé pour le moment."
                    : "Aucun contrôle enregistré aujourd'hui."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {items.map((item) => {
                  if (estVoile) {
                    const v = item as Vehicule;
                    return (
                      <li
                        key={v.id}
                        className="card mobile-flat flex items-start justify-between gap-3 border-l-4 border-danger p-4"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-text-main">{v.immatriculation}</p>
                          <p className="text-xs text-text-muted">
                            {[v.marque, v.modele].filter(Boolean).join(" ") ||
                              "Modèle non renseigné"}
                          </p>
                          {v.date_signalement_vol && (
                            <p className="mt-0.5 text-xs text-text-muted">
                              Signalé le {formatDate(v.date_signalement_vol)}
                            </p>
                          )}
                        </div>
                        <span className="badge badge-danger shrink-0 text-xs">VOLÉ</span>
                      </li>
                    );
                  }

                  const c = item as Controle;
                  const resultat = RESULTATS[c.resultat];
                  return (
                    <li key={c.id} className="card mobile-flat p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 font-semibold text-text-main">
                            <Car className="size-4 shrink-0 text-text-muted" aria-hidden="true" />
                            <span className="truncate">
                              {c.immatriculation ?? `Contrôle n°${c.id}`}
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-text-muted">
                            {c.chauffeur_nom ?? "Chauffeur non renseigné"}
                          </p>
                          <p className="text-xs text-text-muted">
                            {formatDateTime(c.date_controle)}
                          </p>
                        </div>
                        <span className={`badge shrink-0 ${resultat?.badge ?? "badge-muted"}`}>
                          {resultat?.label ?? c.resultat}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  );
}

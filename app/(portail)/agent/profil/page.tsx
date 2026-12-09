"use client";

import { useEffect, useState } from "react";
import { Car, ClipboardList, Flame, WifiOff } from "lucide-react";
import { api } from "@/lib/api";
import { controlesRoutes, vehiculesRoutes } from "@/lib/apiRoutes";
import { formatDateTime } from "@/lib/api";
import { useAuthStore, useOfflineStore, useVehiculesStore } from "@/stores";
import type { Controle, Vehicule } from "@/types";

const TABS = [
  { key: "controles", label: "Mes contrôles du jour", icon: <ClipboardList className="size-4" /> },
  { key: "volee", label: "Véhicules volés", icon: <Flame className="size-4 text-danger" /> },
] as const;

type OngletKey = (typeof TABS)[number]["key"];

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

  useEffect(() => {
    let annule = false;
    async function charger() {
      setLoading(true);
      setError(null);
      try {
        const [controlesRes, vehiculesRes] = await Promise.all([
          api(`${controlesRoutes.list}?date_controle=${encodeURIComponent(aujourdHui)}`),
          api(`${vehiculesRoutes.list}?est_vole=true`),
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
  }, [onglet]);

  if (!hydrated || !token) return null;

  const estVoile = onglet === "volee";
  const items = estVoile ? vehiculesVoles : controles;

  return (
    <div className="min-h-screen bg-background">
      {!online && (
        <div className="bg-surface border-b border-border px-4 py-2">
          <span className="text-xs text-text-muted">
            <WifiOff className="size-3.5 inline mr-1" /> Mode hors-ligne
          </span>
        </div>
      )}

      <div className="border-b border-border bg-surface sticky top-0 z-10">
        <div className="flex overflow-x-auto space-x-1 px-2 pb-1 scrollbar-hide sm:px-4">
          {TABS.map((tab) => {
            const actif = onglet === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setOnglet(tab.key)}
                className={`shrink-0 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                  actif
                    ? "border-primary text-primary"
                    : "border-transparent text-text-muted hover:text-text-main hover:bg-surface/50"
                }`}
              >
                {tab.icon}
                <span className="ml-1">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 sm:px-6 py-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="h-8 w-32 rounded-full bg-border animate-pulse mb-4" />
            <p className="text-sm text-text-muted">Chargement…</p>
          </div>
        ) : error ? (
          <div className="card mobile-flat p-4 text-center">
            <p className="alert-error">{error}</p>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-bold text-text-main">
                {estVoile ? "Véhicules signalés volés" : "Contrôles effectués aujourd'hui"}
              </h2>
              <p className="text-sm text-text-muted">{aujourdHui}</p>
            </div>

            {items.length === 0 ? (
              <div className="card mobile-flat p-8 text-center">
                <p className="text-text-muted">
                  {estVoile
                    ? "Aucun véhicule volé signalé pour le moment."
                    : "Aucun contrôle enregistré aujourd'hui."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => {
                  if (estVoile) {
                    const v = item as Vehicule;
                    return (
                      <div
                        key={v.id}
                        className="card mobile-flat p-3 border-l-4 border-danger"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-text-main">
                              {v.immatriculation}
                            </p>
                            <p className="text-xs text-text-muted">
                              {v.marque ?? ""} {v.modele ?? ""}
                            </p>
                            <p className="text-xs text-text-muted">
                              {v.statut === "immobilise"
                                ? "Statut : Immobilisé"
                                : v.statut === "suspendu"
                                  ? "Statut : Suspendu"
                                  : `Statut : ${v.statut}`}
                            </p>
                          </div>
                          <span className="badge badge-danger text-xs">
                            VOLÉ
                          </span>
                        </div>
                      </div>
                    );
                  }
                  const c = item as Controle;
                  return (
                    <div key={c.id} className="card mobile-flat p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-text-main">
                            {c.immatriculation ?? `Contrôle n°${c.id}`}
                          </p>
                          <p className="text-xs text-text-muted">
                            {c.chauffeur_nom ?? "Chauffeur non renseigné"}
                          </p>
                          <p className="text-xs text-text-muted">
                            {formatDateTime(c.date_controle)}
                          </p>
                        </div>
                        <span className={`text-xs font-medium px-2 py-1 rounded-md ${
                          c.resultat === "autorise"
                            ? "bg-success/10 text-success"
                            : c.resultat === "non_autorise"
                              ? "bg-danger/10 text-danger"
                              : "bg-warning/10 text-warning"
                        }`}>
                          {c.resultat === "autorise"
                            ? "Autorisé"
                            : c.resultat === "non_autorise"
                              ? "Non autorisé"
                              : "À renouveler"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

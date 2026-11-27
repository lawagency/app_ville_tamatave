"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Filter, AlertCircle, CheckCircle, X, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { DataTable, CellTitle, PageHeader } from "@/components/ui";
import Skeleton from "@/components/Skeleton";
import { Alerte, GRAVITES_ALERTE, STATUTS_ALERTE, TYPES_ALERTE } from "@/types";
import { useAlertesStore } from "@/stores";
import { api } from "@/lib/api";

function StatutBadge({ statut }: { statut: STATUTS_ALERTE }) {
  const config = {
    nouvelle: { label: "Nouvelle", tone: "warning" as const },
    lue: { label: "Lue", tone: "muted" as const },
    traitee: { label: "Traitée", tone: "success" as const },
    ignoree: { label: "Ignorée", tone: "danger" as const },
  };
  const badge = config[statut];
  return (
    <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
  );
}

function GraviteBadge({ gravite }: { gravite: GRAVITES_ALERTE }) {
  const config = {
    basse: { label: "Basse", tone: "success" as const },
    normale: { label: "Normale", tone: "primary" as const },
    haute: { label: "Haute", tone: "warning" as const },
    critique: { label: "Critique", tone: "danger" as const },
  };
  const badge = config[gravite];
  return (
    <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
  );
}

export function AlertesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const statutFiltre = (searchParams.get("statut") as STATUTS_ALERTE) ?? null;
  const graviteFiltre = (searchParams.get("gravite") as GRAVITES_ALERTE) ?? null;

  const alertes = useAlertesStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    useAlertesStore.getState().fetchAll();
    setLoading(false);
  }, []);

  const handleFiltre = (type: "statut" | "gravite", valeur: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (valeur) {
      params.set(type, valeur);
    } else {
      params.delete(type);
    }
    router.push(`/admin/alertes?${params.toString()}`);
  };

  const handleTraiter = async (id: number, action: "traiter" | "ignorer") => {
    try {
      await api(`/alertes/${id}/${action}`);
      alertes.fetchAll();
    } catch (e) {
      console.error("Erreur lors du traitement:", e);
    }
  };

  const alertesFiltrees = alertes.items.filter((a) => {
    if (statutFiltre && a.statut !== statutFiltre) return false;
    if (graviteFiltre && a.gravite !== graviteFiltre) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alertes"
        subtitle={
          <span>
            {alertesFiltrees.length} alerte{alertesFiltrees.length > 1 ? "s" : ""} {statutFiltre ? `(${statutFiltre})` : ""}
            {graviteFiltre && ` — Gravité: ${graviteFiltre}`}
          </span>
        }
        action={
          <Link href="/admin" className="btn-ghost inline-flex items-center gap-2">
            <ChevronLeft className="size-4" />
            Retour au dashboard
          </Link>
        }
      />

      {/* Filtres */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-text-muted" />
            <span className="text-sm font-medium">Filtres :</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleFiltre("statut", null)}
              className={`px-3 py-1 text-xs rounded-full transition-colors ${
                !statutFiltre ? "bg-primary text-white" : "border border-border text-text-muted hover:bg-background"
              }`}
            >
              Tous les statuts
            </button>
            {Object.entries(STATUTS_ALERTE).map(([key, value]) => (
              <button
                key={key}
                onClick={() => handleFiltre("statut", key as STATUTS_ALERTE)}
                className={`px-3 py-1 text-xs rounded-full transition-colors ${
                  statutFiltre === key ? "bg-primary text-white" : "border border-border text-text-muted hover:bg-background"
                }`}
              >
                {value.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleFiltre("gravite", null)}
              className={`px-3 py-1 text-xs rounded-full transition-colors ${
                !graviteFiltre ? "bg-secondary text-white" : "border border-border text-text-muted hover:bg-background"
              }`}
            >
              Toutes les gravités
            </button>
            {Object.entries(GRAVITES_ALERTE).map(([key, value]) => (
              <button
                key={key}
                onClick={() => handleFiltre("gravite", key as GRAVITES_ALERTE)}
                className={`px-3 py-1 text-xs rounded-full transition-colors ${
                  graviteFiltre === key ? "bg-secondary text-white" : "border border-border text-text-muted hover:bg-background"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tableau des alertes */}
      {alertes.error && <p className="alert-error">{alertes.error}</p>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="card">
              <Skeleton className="h-5 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : alertesFiltrees.length === 0 ? (
        <div className="card text-center py-12">
          <AlertCircle className="mx-auto size-12 text-text-muted mb-4" />
          <h3 className="text-lg font-semibold text-text-main mb-2">Aucune alerte</h3>
          <p className="text-text-muted">
            {statutFiltre || graviteFiltre
              ? "Aucune alerte ne correspond aux filtres sélectionnés."
              : "Toutes les alertes ont été traitées."
            }
          </p>
        </div>
      ) : (
        <DataTable
          loading={loading}
          rows={alertesFiltrees}
          columns={[
            {
              label: "Date",
              render: (a) => <CellTitle title={new Date(a.created_at).toLocaleDateString("fr-FR")} />,
            },
            {
              label: "Type",
              render: (a) => a.type_alerte ? TYPES_ALERTE[a.type_alerte] : "Type inconnu",
            },
            {
              label: "Message",
              render: (a) => (
                <span className="max-w-md truncate" title={a.message}>
                  {a.message.length > 100 ? `${a.message.substring(0, 100)}...` : a.message}
                </span>
              ),
            },
            {
              label: "Gravité",
              render: (a) => <GraviteBadge gravite={a.gravite} />,
            },
            {
              label: "Cible",
              render: (a) => {
                if (!a.cible_type || !a.cible_id) return "—";
                const targetName = {
                  vehicule: () => a.vehicule_id ? `Véhicule #${a.vehicule_id}` : "—",
                  chauffeur: () => a.chauffeur_id ? `Chauffeur #${a.chauffeur_id}` : "—",
                  proprietaire: () => a.proprietaire_id ? `Propriétaire #${a.proprietaire_id}` : "—",
                  document: () => a.document_id ? `Document #${a.document_id}` : "—",
                  controle: () => a.controle_id ? `Contrôle #${a.controle_id}` : "—",
                }[a.cible_type as keyof typeof a]?.() ?? "—";
                return (
                  <Link href={`/${a.cible_type}s/${a.cible_id}`} className="text-primary hover:underline">
                    {targetName}
                  </Link>
                );
              },
            },
            {
              label: "Statut",
              render: (a) => <StatutBadge statut={a.statut} />,
            },
            {
              label: "Actions",
              render: (a) => (
                <div className="flex gap-2">
                  {a.statut === "nouvelle" || a.statut === "lue" ? (
                    <>
                      <button
                        onClick={() => handleTraiter(a.id, "traiter")}
                        className="btn-success btn-sm flex items-center gap-1"
                      >
                        <CheckCircle className="size-3.5" />
                        Traiter
                      </button>
                    </>
                  ) : a.statut !== "ignoree" && (
                    <button
                      onClick={() => handleTraiter(a.id, "ignorer")}
                      className="btn-danger btn-sm flex items-center gap-1"
                    >
                      <X className="size-3.5" />
                      Ignorer
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
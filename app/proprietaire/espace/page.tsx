"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Car,
  ClipboardList,
  Contact,
  FileText,
  QrCode,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import Skeleton from "@/components/Skeleton";
import { StatusBadge } from "@/components/ui";
import { api, formatDate } from "@/lib/api";
import { documentsRoutes } from "@/lib/apiRoutes";
import { peutVoir } from "@/lib/espaces";
import { completion } from "@/lib/maFiche";
import { STATUTS_FICHE, type Document } from "@/types";
import {
  useAuthStore,
  useMaFicheStore,
  useMesChauffeursStore,
  useMesVehiculesStore,
} from "@/stores";

type ApiList<T> = T[] | { data?: T[] };

function listFromResponse<T>(response: ApiList<T>): T[] {
  return Array.isArray(response) ? response : response.data ?? [];
}

function CarteKpi({
  label,
  valeur,
  aide,
  icon: Icon,
}: {
  label: string;
  valeur: string;
  aide?: string;
  icon: LucideIcon;
}) {
  return (
    <div className="card flex items-start gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-text-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold text-text-main">{valeur}</p>
        {aide && <p className="mt-1 text-xs text-text-muted">{aide}</p>}
      </div>
    </div>
  );
}

/** Tableau de bord du propriétaire. */
export default function EspaceTableauDeBord() {
  const user = useAuthStore((s) => s.user);
  const { fiche, error } = useMaFicheStore();
  const vehicules = useMesVehiculesStore();
  const chauffeurs = useMesChauffeursStore();
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [documentsError, setDocumentsError] = useState<string>();

  const voitVehicules = peutVoir(user, "mes_vehicules");
  const voitChauffeurs = peutVoir(user, "mes_chauffeurs");
  const voitDocuments = peutVoir(user, "mes_documents");
  const ficheId = fiche?.id;

  useEffect(() => {
    if (voitVehicules) void useMesVehiculesStore.getState().fetchAll();
  }, [voitVehicules]);

  useEffect(() => {
    if (voitChauffeurs) void useMesChauffeursStore.getState().fetchAll();
  }, [voitChauffeurs]);

  useEffect(() => {
    if (!voitDocuments || !ficheId) return;
    let annule = false;
    setDocuments(null);
    setDocumentsError(undefined);
    api<ApiList<Document>>(documentsRoutes.mesDocuments)
      .then((reponse) => {
        if (!annule) setDocuments(listFromResponse(reponse));
      })
      .catch((e) => {
        if (!annule) {
          setDocumentsError(
            e instanceof Error ? e.message : "Impossible de charger vos documents.",
          );
        }
      });
    return () => {
      annule = true;
    };
  }, [voitDocuments, ficheId]);

  if (error) return <p className="alert-error">{error}</p>;
  if (!fiche) {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const { manquants, pct } = completion(fiche);
  const statut = STATUTS_FICHE[fiche.statut ?? "en_verification"];

  const pretVehicules = voitVehicules && !vehicules.loading && !vehicules.error;
  const pretChauffeurs = voitChauffeurs && !chauffeurs.loading && !chauffeurs.error;
  const pretDocuments = voitDocuments && documents !== null && !documentsError;

  const enRegle = vehicules.items.filter((v) => v.statut === "en_regle").length;
  const actifs = chauffeurs.items.filter((c) => c.statut_professionnel === "actif").length;
  const documentsEnAttente =
    documents?.filter((document) => document.statut === "en_attente").length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary">Tableau de bord</h1>
        <p className="mt-1 text-text-muted">Vue d&apos;ensemble de votre activité</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <CarteKpi
          label="Véhicules"
          icon={Car}
          valeur={pretVehicules ? String(vehicules.items.length) : "—"}
          aide={
            pretVehicules && vehicules.items.length > 0 ? `${enRegle} en règle` : undefined
          }
        />
        <CarteKpi
          label="Chauffeurs"
          icon={Contact}
          valeur={pretChauffeurs ? String(chauffeurs.items.length) : "—"}
          aide={
            pretChauffeurs && chauffeurs.items.length > 0
              ? `${actifs} actif${actifs > 1 ? "s" : ""}`
              : undefined
          }
        />
        <CarteKpi label="Contrôles" icon={QrCode} valeur="—" />
        <CarteKpi
          label="Documents"
          icon={FileText}
          valeur={pretDocuments && documents ? String(documents.length) : "—"}
          aide={
            pretDocuments && documents && documents.length > 0
              ? `${documentsEnAttente} en attente de validation`
              : undefined
          }
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-text-muted">Profil complété</p>
              <p className="mt-2 text-3xl font-bold text-text-main">{pct} %</p>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <ClipboardList className="size-5" />
            </span>
          </div>

          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-background">
            <div
              className={`h-full rounded-full ${pct === 100 ? "bg-secondary" : "bg-accent"}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <p className="mt-3 text-sm text-text-muted">
            {manquants.length === 0
              ? "Toutes vos informations sont renseignées."
              : `${manquants.length} information${manquants.length > 1 ? "s" : ""} à ajouter.`}
          </p>

          {manquants.length > 0 && (
            <Link
              href="/proprietaire/espace/profil"
              className="btn-primary mt-5 inline-flex items-center gap-2"
            >
              Compléter mon profil
            </Link>
          )}
        </section>

        <section className="card">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-text-muted">Dossier</p>
              <div className="mt-3">
                <StatusBadge tone={statut.tone} label={statut.label} />
              </div>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <ShieldCheck className="size-5" />
            </span>
          </div>

          <p className="mt-4 text-sm text-text-muted">
            Inscrit le {formatDate(fiche.created_at)}
          </p>
        </section>
      </div>
    </div>
  );
}

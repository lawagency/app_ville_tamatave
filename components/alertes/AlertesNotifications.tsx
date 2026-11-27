"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  Car,
  ClipboardCheck,
  FileClock,
  FileWarning,
  FolderOpen,
  ShieldAlert,
  UserRoundX,
} from "lucide-react";
import { lienAlerte } from "@/lib/alerteNavigation";
import { useAlertesStore, useAuthStore, useUiStore } from "@/stores";
import type { Alerte, TypeAlerte } from "@/types";
import { TYPES_ALERTE } from "@/types";

type FiltreStatut = "toutes" | "non_lues" | "lues";

const TYPES = Object.keys(TYPES_ALERTE) as TypeAlerte[];

const ICONES: Record<TypeAlerte, typeof Bell> = {
  document_expire: FileWarning,
  document_bientot_expire: FileClock,
  document_soumis: FileClock,
  dossier_incomplet: FolderOpen,
  vehicule_sans_chauffeur: Car,
  vehicule_en_vente: Car,
  chauffeur_sans_affectation: UserRoundX,
  changement_proprietaire: ArrowLeftRight,
  suspension_statut: ShieldAlert,
  controle_a_suivre: ClipboardCheck,
  paiement_impaye: AlertTriangle,
  vehicule_non_conforme: Car,
  chauffeur_blackliste: ShieldAlert,
  vente_en_attente: ArrowLeftRight,
  attribution_en_attente: UserRoundX,
  autre: Bell,
};

const COULEURS: Record<TypeAlerte, string> = {
  document_expire: "border-danger bg-danger/5 text-danger",
  document_bientot_expire: "border-accent bg-accent/10 text-text-main",
  document_soumis: "border-primary bg-primary/5 text-primary",
  dossier_incomplet: "border-accent bg-accent/10 text-text-main",
  vehicule_sans_chauffeur: "border-accent bg-accent/10 text-text-main",
  vehicule_en_vente: "border-primary bg-primary/5 text-primary",
  chauffeur_sans_affectation: "border-accent bg-accent/10 text-text-main",
  changement_proprietaire: "border-primary bg-primary/5 text-primary",
  suspension_statut: "border-danger bg-danger/5 text-danger",
  controle_a_suivre: "border-accent bg-accent/10 text-text-main",
  paiement_impaye: "border-danger bg-danger/5 text-danger",
  vehicule_non_conforme: "border-danger bg-danger/5 text-danger",
  chauffeur_blackliste: "border-danger bg-danger/5 text-danger",
  vente_en_attente: "border-primary bg-primary/5 text-primary",
  attribution_en_attente: "border-primary bg-primary/5 text-primary",
  autre: "border-primary bg-primary/5 text-primary",
};

function estNonLue(alerte: Alerte) {
  return alerte.statut === "nouvelle" && !alerte.lu;
}

function dateAlerte(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date inconnue"
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export default function AlertesNotifications() {
  const router = useRouter();
  const setNotificationsOpen = useUiStore((state) => state.setNotificationsOpen);
  const role = useAuthStore((state) => state.user?.role);
  const alertes = useAlertesStore((state) => state.items);
  const loading = useAlertesStore((state) => state.loading);
  const error = useAlertesStore((state) => state.error);
  const markAsRead = useAlertesStore((state) => state.markAsRead);
  const [filtreType, setFiltreType] = useState<TypeAlerte | "toutes">("toutes");
  const [filtreStatut, setFiltreStatut] = useState<FiltreStatut>("toutes");
  const [lectureEnCours, setLectureEnCours] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string>();

  function naviguer(href: string) {
    setNotificationsOpen(false);
    router.push(href);
  }

  const visibles = useMemo(
    () =>
      alertes.filter((alerte) => {
        if (filtreType !== "toutes" && alerte.type_alerte !== filtreType) return false;
        if (filtreStatut === "non_lues") return estNonLue(alerte);
        if (filtreStatut === "lues") return !estNonLue(alerte);
        return true;
      }),
    [alertes, filtreStatut, filtreType],
  );

  async function ouvrirAlerte(alerte: Alerte) {
    try {
      naviguer(await lienAlerte(alerte, role));
    } catch (e) {
      setActionError(
        e instanceof Error
          ? `Impossible d’ouvrir la fiche liée à cette alerte : ${e.message}`
          : "Impossible d’ouvrir la fiche liée à cette alerte.",
      );
    }
  }

  async function marquerCommeLue(alerte: Alerte) {
    setLectureEnCours(alerte.id);
    setActionError(undefined);
    try {
      await markAsRead(alerte.id);
    } catch (e) {
      setActionError(
        e instanceof Error ? e.message : "Impossible de marquer cette alerte comme lue.",
      );
    } finally {
      setLectureEnCours(null);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-border p-3">
        <label className="block">
          <span className="sr-only">Filtrer par type d’alerte</span>
          <select
            className="input-field text-sm"
            value={filtreType}
            onChange={(event) => setFiltreType(event.target.value as TypeAlerte | "toutes")}
          >
            <option value="toutes">Tous les types</option>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {TYPES_ALERTE[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="sr-only">Filtrer par état de lecture</span>
          <select
            className="input-field text-sm"
            value={filtreStatut}
            onChange={(event) => setFiltreStatut(event.target.value as FiltreStatut)}
          >
            <option value="toutes">Lues et non lues</option>
            <option value="non_lues">Non lues</option>
            <option value="lues">Lues</option>
          </select>
        </label>
      </div>

      {(error || actionError) && <p className="alert-error m-3">{actionError ?? error}</p>}

      {loading && alertes.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-text-muted">Chargement des alertes…</p>
      ) : visibles.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-text-muted">
          {alertes.length === 0
            ? "Aucune alerte à afficher."
            : "Aucune alerte ne correspond à ces filtres."}
        </p>
      ) : (
        <ul className="flex-1 divide-y divide-border overflow-y-auto">
          {visibles.map((alerte) => {
            const Icon = ICONES[alerte.type_alerte] ?? Bell;
            const nonLue = estNonLue(alerte);
            return (
              <li
                key={alerte.id}
                className={`flex flex-wrap items-center gap-3 border-l-4 px-4 py-4 ${
                  COULEURS[alerte.type_alerte] ?? "border-primary bg-primary/5 text-primary"
                }`}
              >
                <button
                  type="button"
                  onClick={() => void ouvrirAlerte(alerte)}
                  className="flex min-w-0 flex-1 items-start gap-2 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-text-main">
                        {TYPES_ALERTE[alerte.type_alerte] ?? "Alerte"}
                      </span>
                      <span className={`badge ${nonLue ? "badge-warning" : "badge-muted"}`}>
                        {nonLue ? "Non lue" : "Lue"}
                      </span>
                    </span>
                    <span className="mt-1 block text-sm text-text-main">{alerte.message}</span>
                    <span className="mt-1 block text-xs text-text-muted">
                      {dateAlerte(alerte.created_at)}
                    </span>
                  </span>
                </button>
                {nonLue && (
                  <button
                    type="button"
                    onClick={() => void marquerCommeLue(alerte)}
                    disabled={lectureEnCours === alerte.id}
                    className="btn-ghost shrink-0 px-2 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {lectureEnCours === alerte.id ? "…" : "Marquer lue"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

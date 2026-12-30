"use client";

import { ChevronRight, X } from "lucide-react";
import { formatDate } from "@/lib/api";
import {
  acheteurAffiche,
  codeVehiculeVente,
  immatriculationVente,
  marqueModeleVente,
  prixVente,
  titreDetailVente,
  typeVehiculeVente,
  vendeurAffiche,
  type ProprietaireConnecte,
} from "@/lib/ventesVehicules";
import type { VenteVehicule } from "@/types";
import { BadgeStatutVente, statutDeVente, VignetteSuivi } from "./VenteElements";

/** Carte de suivi : Mes ventes (vendeur) et Mes demandes d'achat (acheteur). */
export default function LigneVente({
  vente,
  onglet,
  moi,
  onOuvrir,
  onAnnuler,
  annulationPossible = false,
}: {
  vente: VenteVehicule;
  onglet: "ventes" | "achats";
  moi?: ProprietaireConnecte | null;
  onOuvrir: () => void;
  /** Annuler la vente (Mes ventes uniquement, action déjà autorisée). */
  onAnnuler?: () => void;
  annulationPossible?: boolean;
}) {
  const statut = statutDeVente(vente);
  const vendeur = vendeurAffiche(vente, moi);
  const acheteur = acheteurAffiche(vente, moi);
  const immatriculation = immatriculationVente(vente) ?? titreDetailVente(vente);
  const code = codeVehiculeVente(vente);
  const description = marqueModeleVente(vente) ?? typeVehiculeVente(vente) ?? null;
  const ligne2 = [description, code && description !== code ? code : null].filter(Boolean).join(" · ");
  const dateDemande = vente.date_demande ?? vente.date_acceptation;

  return (
    <li className="min-w-0">
      <div className="flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
        <button
          type="button"
          onClick={onOuvrir}
          className="flex min-w-0 flex-1 items-stretch text-left outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <VignetteSuivi vente={vente} />

          <span className="flex min-w-0 flex-1 flex-col gap-1 p-3">
            {/* Ligne 1 : immatriculation + badge statut (une seule fois) */}
            <span className="flex items-start justify-between gap-2">
              <span className="min-w-0 break-words text-sm font-bold text-text-main">
                {immatriculation}
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <BadgeStatutVente statut={statut} />
                <ChevronRight className="size-4 shrink-0 text-text-muted" />
              </span>
            </span>

            {/* Ligne 2 : marque modèle ou type, code véhicule */}
            {ligne2 && (
              <span className="min-w-0 break-words text-xs text-text-muted">{ligne2}</span>
            )}

            {/* Ligne 3 : prix */}
            <span className="text-base font-bold text-primary">{prixVente(vente)}</span>

            {/* Ligne 4 : vendeur et acheteur en 2 colonnes */}
            <span className="grid grid-cols-2 gap-2">
              <span className="min-w-0">
                <span className="block text-[11px] text-text-muted">Vendeur</span>
                <span
                  className={`block break-words text-xs font-semibold ${
                    vendeur === "Moi-même" ? "text-primary" : "text-text-main"
                  }`}
                >
                  {vendeur}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] text-text-muted">Acheteur</span>
                {acheteur ? (
                  <span
                    className={`block break-words text-xs font-semibold ${
                      acheteur === "Moi-même" ? "text-primary" : "text-text-main"
                    }`}
                  >
                    {acheteur}
                  </span>
                ) : (
                  <span className="block break-words text-xs text-text-muted">
                    Pas encore d&apos;acheteur
                  </span>
                )}
              </span>
            </span>

            {/* Ligne 5 : dates */}
            <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-text-muted">
              <span>Mise en vente : {formatDate(vente.date_mise_en_vente)}</span>
              {dateDemande && <span>Demande : {formatDate(dateDemande)}</span>}
            </span>
          </span>
        </button>

        {onglet === "ventes" && annulationPossible && onAnnuler && (
          <div className="flex justify-end border-t border-border px-3 py-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAnnuler();
              }}
              className="inline-flex min-h-8 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-xs font-medium text-danger hover:bg-danger/10"
            >
              <X className="size-3.5 shrink-0" />
              Annuler la vente
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

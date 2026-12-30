"use client";

import { Check } from "lucide-react";
import { formatDate } from "@/lib/api";
import {
  caracteristiquesVehiculeVente,
  immatriculationVente,
  prixVente,
  titreAnnonceVente,
  vendeurAffiche,
  type ProprietaireConnecte,
} from "@/lib/ventesVehicules";
import { StatusBadge } from "@/components/ui";
import type { VenteVehicule } from "@/types";
import { PhotoVente } from "./VenteElements";

/** Carte d'une annonce d'un autre propriétaire : photo, prix, vendeur et demande d'achat. */
export default function AnnonceVente({
  vente,
  moi,
  peutDemander,
  enCours = false,
  onOuvrir,
  onDemander,
}: {
  vente: VenteVehicule;
  moi?: ProprietaireConnecte | null;
  peutDemander: boolean;
  enCours?: boolean;
  onOuvrir: () => void;
  onDemander: () => void;
}) {
  const immatriculation = immatriculationVente(vente);
  const caracteristiques = caracteristiquesVehiculeVente(vente).join(" · ");

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
      {/* Partie cliquable : ouvre le détail de l'annonce */}
      <button
        type="button"
        onClick={onOuvrir}
        className="flex min-w-0 flex-1 flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="relative block w-full">
          <PhotoVente vente={vente} iconClassName="size-8" />
          <span className="absolute left-2 top-2">
            <StatusBadge tone="primary" label="En vente" />
          </span>
          {immatriculation && (
            <span className="absolute right-2 top-2 inline-flex max-w-[55%] truncate rounded-[var(--radius-sm)] border border-border bg-surface/90 px-1.5 py-0.5 text-xs font-semibold text-text-main">
              {immatriculation}
            </span>
          )}
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-1 p-3">
          <span className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate font-semibold text-text-main">
              {titreAnnonceVente(vente)}
            </span>
            <span className="shrink-0 text-base font-bold text-primary">{prixVente(vente)}</span>
          </span>
          {caracteristiques && (
            <span className="truncate text-xs text-text-muted">{caracteristiques}</span>
          )}
          <span className="mt-1 flex items-center justify-between gap-2 border-t border-border pt-1.5 text-xs">
            <span className="min-w-0 truncate text-text-muted">
              Vendeur :{" "}
              <span className="font-medium text-text-main">{vendeurAffiche(vente, moi)}</span>
            </span>
            <span className="shrink-0 text-text-muted">
              {formatDate(vente.date_mise_en_vente)}
            </span>
          </span>
        </span>
      </button>

      {/* Action : ne doit pas ouvrir le détail */}
      <div className="p-3 pt-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDemander();
          }}
          disabled={!peutDemander || enCours}
          title={
            !peutDemander ? "La permission de modifier les ventes est nécessaire." : undefined
          }
          className="btn-primary inline-flex min-h-10 w-full items-center justify-center gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="size-4 shrink-0" />
          Demander l&apos;achat
        </button>
        {!peutDemander && (
          <p className="mt-1 text-xs text-text-muted">Permission de demande d&apos;achat manquante.</p>
        )}
      </div>
    </article>
  );
}

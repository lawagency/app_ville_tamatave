"use client";

import { useState } from "react";
import { StatusDot } from "@/components/ui";
import {
  STATUTS_PROFESSIONNELS,
  situationDe,
  type Chauffeur,
  type StatutProfessionnel,
} from "@/types";
import { toast, useChauffeursStore, useMesChauffeursStore } from "@/stores";
import { nomChauffeur } from "./ChauffeurStatutModals";

/** Couleur pleine du bouton actif, avec le token de sa situation. */
const REMPLI: Record<StatutProfessionnel, string> = {
  actif: "bg-secondary text-white dark:text-background",
  inactif: "bg-text-muted text-background",
  suspendu: "bg-danger text-white dark:text-background",
};

/**
 * Situation de travail d'un chauffeur : gérée par son propriétaire depuis son espace,
 * ou par la mairie au guichet. Trois boutons collés si `modifiable` ; la liste noire prime.
 */
export default function SituationChauffeur({
  chauffeur: c,
  modifiable,
  espace = "proprietaire",
  onChange,
}: {
  chauffeur: Chauffeur;
  modifiable: boolean;
  /** Route utilisée : `/chauffeurs/mes-chauffeurs` (propriétaire) ou `/chauffeurs` (mairie). */
  espace?: "mairie" | "proprietaire";
  /** Fiche renvoyée par l'API après le changement. */
  onChange?: (fiche: Chauffeur) => void;
}) {
  const [enCours, setEnCours] = useState(false);

  async function changer(situation: StatutProfessionnel) {
    setEnCours(true);
    const store = espace === "mairie" ? useChauffeursStore : useMesChauffeursStore;
    try {
      const fiche = await store.getState().update(c.id, { statut_professionnel: situation });
      onChange?.(fiche);
      toast.success(
        `${nomChauffeur(c)} : ${STATUTS_PROFESSIONNELS[situation].label.toLowerCase()}`,
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setEnCours(false);
    }
  }

  if (c.est_blackliste) {
    return (
      <span title="Décision de la mairie">
        <StatusDot tone="danger" label="Liste noire" />
      </span>
    );
  }

  if (!modifiable) {
    const { label, tone } = situationDe(c);
    return <StatusDot tone={tone} label={label} />;
  }

  return (
    <div
      role="group"
      aria-label={`Situation de ${nomChauffeur(c)}`}
      onClick={(e) => e.stopPropagation()}
      className="flex w-full overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface sm:w-auto"
    >
      {(Object.keys(STATUTS_PROFESSIONNELS) as StatutProfessionnel[]).map((s) => {
        const actif = c.statut_professionnel === s;
        return (
          <button
            key={s}
            type="button"
            onClick={() => changer(s)}
            disabled={enCours}
            aria-pressed={actif}
            className={`min-h-11 flex-1 border-r border-border px-2 text-xs font-semibold transition-colors last:border-r-0 disabled:cursor-wait disabled:opacity-60 sm:min-h-9 sm:flex-none sm:px-3 ${
              actif
                ? REMPLI[s]
                : "bg-surface text-text-main hover:bg-primary/5 hover:text-primary"
            }`}
          >
            {STATUTS_PROFESSIONNELS[s].label}
          </button>
        );
      })}
    </div>
  );
}

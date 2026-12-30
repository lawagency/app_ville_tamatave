"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/api";
import {
  coordonneesControle,
  infosResultatControle,
  infosStatutControle,
  libelleTypeControle,
  nomAgentControle,
  nomChauffeurControle,
} from "@/lib/controles";
import type { Controle } from "@/types";

type Entree = { label: string; valeur: ReactNode; pleine?: boolean };

function valeurOuTiret(valeur: ReactNode): ReactNode {
  return valeur === null || valeur === undefined || valeur === "" ? (
    <span className="text-text-muted">—</span>
  ) : (
    valeur
  );
}

/** Détail d'un contrôle du propriétaire : panneau à droite sur PC, plein écran sur mobile. */
export default function DetailControle({
  controle,
  onFermer,
}: {
  controle: Controle;
  onFermer: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onFermer]);

  if (typeof document === "undefined") return null;

  const existe = (cle: keyof Controle) => Object.prototype.hasOwnProperty.call(controle, cle);
  const resultat = infosResultatControle(controle.resultat);
  const statut = infosStatutControle(controle.statut);
  const type = libelleTypeControle(controle.type_controle);
  const chauffeur = nomChauffeurControle(controle);
  const agent = nomAgentControle(controle);
  const coordonnees = coordonneesControle(controle);
  const immatriculation = controle.immatriculation?.trim() || null;
  const identifiantVehicule = controle.vehicule_identifiant?.trim() || null;

  const entrees: Entree[] = [
    { label: "Date", valeur: formatDateTime(controle.date_controle) },
    { label: "Type", valeur: valeurOuTiret(type) },
    {
      label: "Résultat",
      valeur: <StatusBadge tone={resultat.tone} label={resultat.label} />,
    },
  ];

  if (existe("statut")) {
    entrees.push({
      label: "Statut",
      valeur: statut ? (
        <StatusBadge tone={statut.tone} label={statut.label} />
      ) : (
        <span className="text-text-muted">—</span>
      ),
    });
  }

  if (existe("immatriculation") || existe("vehicule_identifiant")) {
    entrees.push({
      label: "Véhicule",
      valeur:
        immatriculation || identifiantVehicule ? (
          <span className="flex min-w-0 flex-col">
            {immatriculation && <span className="font-semibold">{immatriculation}</span>}
            {identifiantVehicule && (
              <code className="break-all text-xs font-normal text-text-muted">
                {identifiantVehicule}
              </code>
            )}
          </span>
        ) : (
          <span className="text-text-muted">—</span>
        ),
    });
  }

  if (existe("chauffeur_nom") || existe("chauffeur_prenom")) {
    entrees.push({ label: "Chauffeur", valeur: valeurOuTiret(chauffeur) });
  }

  if (existe("reference")) {
    entrees.push({ label: "Référence", valeur: valeurOuTiret(controle.reference?.trim()) });
  }

  if (
    existe("agent_nom") ||
    existe("agent_identifiant") ||
    existe("utilisateur_nom") ||
    existe("utilisateur_prenom")
  ) {
    entrees.push({ label: "Agent", valeur: valeurOuTiret(agent) });
  }

  if (existe("corps_controle_nom")) {
    entrees.push({
      label: "Unité de contrôle",
      valeur: valeurOuTiret(controle.corps_controle_nom?.trim()),
    });
  }

  if (existe("corps_controle_type_nom")) {
    entrees.push({
      label: "Catégorie de l'unité",
      valeur: valeurOuTiret(controle.corps_controle_type_nom?.trim()),
    });
  }

  if (existe("service_rattachement")) {
    entrees.push({
      label: "Service de rattachement",
      valeur: valeurOuTiret(controle.service_rattachement?.trim()),
    });
  }

  if (existe("suites_donnees")) {
    entrees.push({
      label: "Suites à donner",
      valeur: (
        <span className="whitespace-pre-line">
          {valeurOuTiret(controle.suites_donnees?.trim())}
        </span>
      ),
      pleine: true,
    });
  }

  if (existe("observations")) {
    entrees.push({
      label: "Observations",
      valeur: (
        <span className="whitespace-pre-line">
          {valeurOuTiret(controle.observations?.trim())}
        </span>
      ),
      pleine: true,
    });
  }

  if (existe("latitude") || existe("longitude")) {
    entrees.push({ label: "Coordonnées", valeur: valeurOuTiret(coordonnees) });
  }

  if (existe("hors_ligne") && controle.hors_ligne) {
    entrees.push({ label: "Hors ligne", valeur: "Oui" });
  }

  if (existe("date_synchronisation") && controle.date_synchronisation) {
    entrees.push({
      label: "Synchronisé le",
      valeur: formatDateTime(controle.date_synchronisation),
    });
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onFermer} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Détail du contrôle n°${controle.id}`}
        className="relative flex h-full w-full flex-col border-border bg-surface sm:max-w-lg sm:border-l"
      >
        {/* En-tête fixe */}
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2.5 sm:px-5">
          <h2 className="min-w-0 flex-1 truncate text-base font-bold text-text-main">
            Contrôle n°{controle.id}
          </h2>
          <button
            type="button"
            onClick={onFermer}
            aria-label="Fermer le détail"
            title="Fermer"
            className="icon-btn shrink-0"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Contenu défilant */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {entrees.map(({ label, valeur, pleine }) => (
              <div
                key={label}
                className={`min-w-0 rounded-[var(--radius-md)] border border-border bg-background px-2.5 py-2 ${
                  pleine ? "sm:col-span-2" : ""
                }`}
              >
                <p className="text-[11px] text-text-muted">{label}</p>
                <div className="break-words text-sm font-medium text-text-main">{valeur}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

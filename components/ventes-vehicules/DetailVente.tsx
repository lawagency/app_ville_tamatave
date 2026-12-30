"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { formatDate } from "@/lib/api";
import {
  acheteurAffiche,
  categorieVehiculeVente,
  chassisVehiculeVente,
  codeVehiculeVente,
  couleurVehiculeVente,
  immatriculationVente,
  prixVente,
  titreDetailVente,
  typeVehiculeVente,
  vendeurAffiche,
  type ProprietaireConnecte,
} from "@/lib/ventesVehicules";
import type { StatutVenteVehicule, VenteVehicule } from "@/types";
import { BadgeStatutVente, PhotoVente, statutDeVente } from "./VenteElements";

const ETAPES = ["En vente", "Demande", "Validation mairie", "Validée"] as const;

/** Index de l'étape en cours dans la ligne d'étapes (absent pour rejetée / annulée). */
function indexEtape(statut?: StatutVenteVehicule): number {
  if (statut === "en_vente") return 0;
  if (statut === "en_attente") return 2;
  if (statut === "validee") return 3;
  return -1;
}

function phraseStatut(
  statut: StatutVenteVehicule | undefined,
  onglet: "marche" | "ventes" | "achats",
): string | null {
  switch (statut) {
    case "en_vente":
      return onglet === "ventes"
        ? "Votre annonce est visible. Aucune vente n'est encore validée."
        : "Annonce visible, pas encore de vente validée.";
    case "en_attente":
      return "La mairie doit valider la vente. Le véhicule reste au vendeur en attendant.";
    case "validee":
      return "La mairie a validé la vente.";
    case "rejetee":
      return "La mairie a rejeté la demande d'achat. Le véhicule reste au vendeur.";
    case "annulee":
      return "Le vendeur a annulé la vente.";
    default:
      return null;
  }
}

function Puce({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center rounded-[var(--radius-sm)] border border-border bg-background px-2 py-0.5 text-xs font-medium text-text-main">
      <span className="truncate">{children}</span>
    </span>
  );
}

function CaseInfo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-[var(--radius-md)] border border-border bg-background px-2.5 py-2">
      <p className="text-[11px] text-text-muted">{label}</p>
      <p className="break-words text-sm font-medium text-text-main">{children}</p>
    </div>
  );
}

function NomPersonne({
  nom,
  absent,
}: {
  nom: string | null;
  absent?: string;
}) {
  if (!nom) {
    return <span className="text-xs font-normal text-text-muted">{absent ?? "Non renseigné"}</span>;
  }
  return (
    <span className={nom === "Moi-même" ? "font-bold text-primary" : "font-semibold"}>
      {nom}
    </span>
  );
}

/** Détail d'une vente : panneau à droite sur PC, plein écran sur mobile. */
export default function DetailVente({
  vente,
  onglet,
  moi,
  onFermer,
  actions,
}: {
  vente: VenteVehicule;
  onglet: "marche" | "ventes" | "achats";
  moi?: ProprietaireConnecte | null;
  onFermer: () => void;
  actions?: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onFermer]);

  if (typeof document === "undefined") return null;

  const statut = statutDeVente(vente, onglet === "marche" ? "en_vente" : undefined);
  const titre = titreDetailVente(vente);
  const immatriculation = immatriculationVente(vente);
  const code = codeVehiculeVente(vente);
  const etape = indexEtape(statut);
  const phrase = phraseStatut(statut, onglet);
  const vendeur = vendeurAffiche(vente, moi);
  const acheteur = acheteurAffiche(vente, moi);

  const caracteristiques = [
    typeVehiculeVente(vente) && { label: "Type", valeur: typeVehiculeVente(vente) },
    categorieVehiculeVente(vente) && {
      label: "Catégorie",
      valeur: categorieVehiculeVente(vente),
    },
    couleurVehiculeVente(vente) && { label: "Couleur", valeur: couleurVehiculeVente(vente) },
    chassisVehiculeVente(vente) && {
      label: "Numéro de châssis",
      valeur: chassisVehiculeVente(vente),
    },
  ].filter(Boolean) as { label: string; valeur: string }[];

  const chips = [
    immatriculation && immatriculation !== titre && { cle: "immat", texte: immatriculation },
    code && code !== titre && code !== immatriculation && { cle: "code", texte: code },
  ].filter(Boolean) as { cle: string; texte: string }[];

  const dates = [
    { label: "Mise en vente", valeur: vente.date_mise_en_vente },
    { label: "Demande", valeur: vente.date_demande ?? vente.date_acceptation ?? null },
    { label: "Décision mairie", valeur: vente.date_validation },
  ].filter((d) => !!d.valeur);

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onFermer} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Détail de l'annonce ${titre}`}
        className="relative flex h-full w-full flex-col border-border bg-surface sm:max-w-lg sm:border-l"
      >
        {/* En-tête fixe */}
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2.5 sm:px-5">
          <h2 className="min-w-0 flex-1 truncate text-base font-bold text-text-main">{titre}</h2>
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
          <div className="space-y-4">
            <div className="overflow-hidden rounded-[var(--radius-md)] border border-border">
              <PhotoVente
                vente={vente}
                ratio="aspect-[16/9]"
                iconClassName="size-5"
                bandeSansPhoto
              />
            </div>

            {chips.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {chips.map((c) => (
                  <Puce key={c.cle}>{c.texte}</Puce>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xl font-bold text-primary">{prixVente(vente)}</p>
              <BadgeStatutVente statut={statut} />
            </div>

            {caracteristiques.length > 0 && (
              <section className="min-w-0">
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Caractéristiques
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {caracteristiques.map(({ label, valeur }) => (
                    <CaseInfo key={label} label={label}>
                      {valeur}
                    </CaseInfo>
                  ))}
                </div>
              </section>
            )}

            <section className="min-w-0">
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                Personnes
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <CaseInfo label="Vendeur">
                  <NomPersonne nom={vendeur} />
                </CaseInfo>
                <CaseInfo label="Acheteur">
                  <NomPersonne nom={acheteur} absent="Pas encore d'acheteur" />
                </CaseInfo>
              </div>
            </section>

            <section className="min-w-0 rounded-[var(--radius-md)] border border-border bg-background p-3">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
                Statut
              </h3>
              {etape >= 0 ? (
                <ol className="grid grid-cols-4 gap-1.5">
                  {ETAPES.map((libelle, index) => {
                    const passee = index < etape;
                    const courante = index === etape;
                    return (
                      <li key={libelle} className="flex min-w-0 flex-col gap-1">
                        <span
                          className={`h-1 w-full rounded-[var(--radius-sm)] ${
                            passee
                              ? "bg-secondary"
                              : courante
                                ? "bg-primary"
                                : "bg-border"
                          }`}
                        />
                        <span
                          className={`break-words text-[11px] leading-tight ${
                            courante
                              ? "font-semibold text-primary"
                              : passee
                                ? "text-text-main"
                                : "text-text-muted"
                          }`}
                        >
                          {libelle}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <BadgeStatutVente statut={statut} />
                </div>
              )}
              {phrase && <p className="mt-2 text-xs text-text-muted">{phrase}</p>}
              {dates.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-border pt-2 text-[11px] text-text-muted">
                  {dates.map((d) => (
                    <span key={d.label}>
                      {d.label} : {formatDate(d.valeur)}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {vente.notes && (
              <section className="min-w-0 rounded-[var(--radius-md)] border border-border bg-background p-3">
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Notes
                </h3>
                <p className="whitespace-pre-line break-words text-sm text-text-main">
                  {vente.notes}
                </p>
              </section>
            )}
          </div>
        </div>

        {/* Actions fixes en bas */}
        {actions && (
          <div className="flex shrink-0 flex-col gap-2 border-t border-border p-3 sm:flex-row sm:justify-end sm:px-5 sm:py-4">
            {actions}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

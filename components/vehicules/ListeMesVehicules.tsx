"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Car, Contact } from "lucide-react";
import Skeleton from "@/components/Skeleton";
import { StatusDot } from "@/components/ui";
import { fichierUrl } from "@/lib/api";
import { AUTORISATIONS_CIRCULATION, STATUTS_VEHICULE, marqueModele, type Vehicule } from "@/types";
import VignetteVehicule from "./VignetteVehicule";

/** Colonnes PC : Véhicule, Type, Chauffeur, Statut, Autorisation, Vente, Menu. */
const GRILLE_PC =
  "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,0.9fr)_auto_auto]";

type Props = {
  rows: Vehicule[];
  loading?: boolean;
  error?: string;
  lien: (v: Vehicule) => string;
  lienChauffeur?: (id: number) => string;
  ventesActives?: Record<number, "en_vente" | "en_attente">;
  menu: (v: Vehicule) => ReactNode;
  vente?: (v: Vehicule) => ReactNode;
  boutonAjouter?: ReactNode;
};

/** Liste des véhicules du propriétaire : tableau sur PC, blocs sur mobile, même markup. */
export default function ListeMesVehicules({
  rows,
  loading = false,
  error,
  lien,
  lienChauffeur,
  ventesActives = {},
  menu,
  vente,
  boutonAjouter,
}: Props) {
  const router = useRouter();
  const vide = !loading && !error && rows.length === 0;

  return (
    <div className="card mobile-flat min-w-0 overflow-visible p-0">
      {error ? (
        <p className="alert-error break-words sm:m-6">{error}</p>
      ) : vide ? (
        <div className="flex flex-col items-center gap-3 px-4 py-12 text-center lg:px-6">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-accent/20 text-text-main">
            <Car className="size-6" />
          </span>
          <p className="text-sm text-text-muted">
            Vous n&apos;avez encore ajouté aucun véhicule.
          </p>
          {boutonAjouter}
        </div>
      ) : (
        <>
          {/* En-tête des colonnes : PC uniquement */}
          <div
            className={`hidden border-b border-border bg-background px-6 py-4 text-xs font-semibold uppercase tracking-wider text-text-muted lg:grid ${GRILLE_PC} lg:items-center lg:gap-4`}
          >
            <span>Véhicule</span>
            <span>Type</span>
            <span>Chauffeur</span>
            <span>Statut</span>
            <span>Autorisation</span>
            <span className="col-span-2 text-right">Actions</span>
          </div>

          <ul className="space-y-3 lg:space-y-0">
            {loading && rows.length === 0
              ? Array.from({ length: 3 }, (_, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-4 rounded-[var(--radius-md)] border border-border p-4 lg:rounded-none lg:border-0 lg:border-b lg:border-border lg:px-6 lg:py-5"
                  >
                    <Skeleton className="h-12 w-16 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </li>
                ))
              : rows.map((v) => {
                  const statut = STATUTS_VEHICULE[v.statut] ?? {
                    label: v.statut,
                    tone: "muted",
                  };
                  const autorisation = AUTORISATIONS_CIRCULATION[v.autorisation_circulation] ?? {
                    label: v.autorisation_circulation,
                    tone: "muted",
                  };
                  const statutVente =
                    ventesActives[v.id] ?? (v.est_a_vendre ? "en_vente" : undefined);
                  const venteAffichee: Record<
                    "en_vente" | "en_attente",
                    { label: string; tone: "primary" | "warning" }
                  > = {
                    en_vente: { label: "En vente", tone: "primary" },
                    en_attente: { label: "Demande d’achat", tone: "warning" },
                  };
                  const actionVente = vente?.(v);
                  const marque = marqueModele(v);

                  return (
                    <li key={v.id}>
                      <div
                        onClick={() => router.push(lien(v))}
                        className={`grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-[var(--radius-md)] border border-border bg-surface p-4 transition-colors lg:items-center lg:gap-4 lg:rounded-none lg:border-0 lg:border-b lg:border-border lg:bg-transparent lg:px-6 lg:py-4 lg:hover:bg-background lg:[&:last-child]:border-b-0 ${GRILLE_PC} lg:grid`}
                      >
                        {/* Véhicule : vignette, immatriculation, code */}
                        <div className="col-start-1 row-start-1 min-w-0 lg:col-start-1 lg:row-start-1">
                          <Link
                            href={lien(v)}
                            onClick={(e) => e.stopPropagation()}
                            className="flex min-w-0 items-center gap-3"
                          >
                            <VignetteVehicule
                              photo={fichierUrl(v.photo_chemin)}
                              className="w-16 lg:w-20"
                            />
                            <div className="min-w-0">
                              <p className="break-words font-semibold text-text-main lg:hover:text-primary">
                                {v.immatriculation}
                              </p>
                              <code className="block break-all text-xs text-text-muted lg:break-normal">
                                {v.identifiant}
                              </code>
                              {v.nom && (
                                <p className="break-words text-xs text-text-muted">{v.nom}</p>
                              )}
                            </div>
                          </Link>
                        </div>

                        {/* Menu actions : en haut à droite sur mobile, dernière colonne sur PC */}
                        <div className="col-start-2 row-start-1 justify-self-end self-start lg:col-start-7 lg:row-start-1 lg:self-center">
                          {menu(v)}
                        </div>

                        {/* Statut et Autorisation : côte à côte sur mobile, deux colonnes sur PC */}
                        <div className="col-span-2 grid grid-cols-2 gap-3 lg:contents">
                          <div className="min-w-0 lg:col-span-1 lg:col-start-4 lg:row-start-1">
                            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted lg:hidden">
                              Statut
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusDot tone={statut.tone} label={statut.label} />
                              {statutVente && (
                                <StatusDot
                                  tone={venteAffichee[statutVente].tone}
                                  label={venteAffichee[statutVente].label}
                                />
                              )}
                              {v.est_vole && <StatusDot tone="danger" label="Volé" />}
                            </div>
                          </div>
                          <div className="min-w-0 lg:col-span-1 lg:col-start-5 lg:row-start-1">
                            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted lg:hidden">
                              Autorisation
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusDot tone={autorisation.tone} label={autorisation.label} />
                            </div>
                          </div>
                        </div>

                        {/* Type : type · catégorie, marque en discret */}
                        <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
                          <div className="flex min-w-0 items-start gap-2">
                            <Car className="mt-0.5 size-4 shrink-0 text-primary" />
                            <div className="min-w-0">
                              <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 lg:flex-col lg:items-start lg:gap-0">
                                <span className="break-words text-sm font-medium text-text-main">
                                  {v.type_nom ?? "—"}
                                </span>
                                {v.categorie_nom && (
                                  <>
                                    <span
                                      aria-hidden="true"
                                      className="text-text-muted lg:hidden"
                                    >
                                      ·
                                    </span>
                                    <span className="break-words text-sm text-text-muted lg:text-xs">
                                      {v.categorie_nom}
                                    </span>
                                  </>
                                )}
                              </div>
                              {marque && (
                                <p className="break-words text-xs text-text-muted">{marque}</p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Chauffeur : nom · type, ou « Sans chauffeur » */}
                        <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-3 lg:row-start-1">
                          <div className="flex min-w-0 items-start gap-2">
                            <Contact className="mt-0.5 size-4 shrink-0 text-primary" />
                            {v.chauffeur_nom ? (
                              <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 lg:flex-col lg:items-start lg:gap-0">
                                {v.chauffeur_actuel_id && lienChauffeur ? (
                                  <Link
                                    href={lienChauffeur(v.chauffeur_actuel_id)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="break-words text-sm font-medium text-text-main hover:text-primary hover:underline"
                                  >
                                    {v.chauffeur_nom}
                                  </Link>
                                ) : (
                                  <span className="break-words text-sm font-medium text-text-main">
                                    {v.chauffeur_nom}
                                  </span>
                                )}
                                {v.chauffeur_type_nom && (
                                  <>
                                    <span
                                      aria-hidden="true"
                                      className="text-text-muted lg:hidden"
                                    >
                                      ·
                                    </span>
                                    <span className="break-words text-xs text-text-muted">
                                      {v.chauffeur_type_nom}
                                    </span>
                                  </>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-text-muted">Sans chauffeur</span>
                            )}
                          </div>
                        </div>

                        {/* Action de vente : ligne du bas sur mobile, avant le menu sur PC */}
                        {actionVente && (
                          <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-6 lg:row-start-1 lg:flex lg:justify-end">
                            {actionVente}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
          </ul>
        </>
      )}
    </div>
  );
}

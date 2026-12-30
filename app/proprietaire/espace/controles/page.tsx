"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  RotateCcw,
  Search,
  type LucideIcon,
} from "lucide-react";
import SelectSearchable from "@/components/SelectSearchable";
import Skeleton from "@/components/Skeleton";
import DetailControle from "@/components/controles/DetailControle";
import Pagination from "@/components/table/Pagination";
import { StatusBadge } from "@/components/ui";
import { api, ApiError, formatDate } from "@/lib/api";
import { controlesRoutes } from "@/lib/apiRoutes";
import {
  immatriculationControle,
  infosResultatControle,
  libelleTypeControle,
  nomChauffeurControle,
} from "@/lib/controles";
import { peutVoir } from "@/lib/espaces";
import { RESULTATS_CONTROLE, type Controle } from "@/types";
import { useAuthStore } from "@/stores";

type ApiList<T> = T[] | { data?: T[] };

const TAILLE_PAGE = 10;

/** Colonnes PC : Date, Véhicule, Type, Résultat, Suite à donner, chevron. */
const GRILLE_PC =
  "lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.15fr)_minmax(0,0.85fr)_minmax(0,0.85fr)_minmax(0,1.1fr)_auto]";

const MESSAGE_ACCES_REFUSE =
  "Accès non autorisé : la permission mes_controles.voir doit être activée dans l'administration.";

function listFromResponse<T>(reponse: ApiList<T>): T[] {
  return Array.isArray(reponse) ? reponse : reponse.data ?? [];
}

function normaliser(texte: string) {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function ChipKpi({ label, valeur }: { label?: string; valeur: string }) {
  return (
    <div className="flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-[var(--radius-md)] border border-border bg-surface px-2 py-1">
      {label && <span className="text-[11px] text-text-muted sm:text-xs">{label}</span>}
      <span className="shrink-0 text-xs font-bold text-text-main">{valeur}</span>
    </div>
  );
}

function EtatVide({
  icon: Icon,
  phrase,
  action,
}: {
  icon: LucideIcon;
  phrase: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-surface px-4 py-12 text-center">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
        <Icon className="size-6" />
      </span>
      <p className="max-w-md text-sm text-text-muted">{phrase}</p>
      {action}
    </div>
  );
}

function PaginationControles({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex justify-center">
      <div className="hidden sm:block">
        <Pagination page={page} pageCount={pageCount} onChange={onChange} />
      </div>
      <div className="flex w-full items-center justify-between gap-2 sm:hidden">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className="btn-secondary inline-flex min-h-9 items-center gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="size-4 shrink-0" />
          Précédent
        </button>
        <span className="min-w-0 whitespace-nowrap text-xs font-medium text-text-muted">
          Page {page} sur {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page === pageCount}
          className="btn-secondary inline-flex min-h-9 items-center gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suivant
          <ChevronRight className="size-4 shrink-0" />
        </button>
      </div>
    </nav>
  );
}

/** Mes contrôles du propriétaire : lecture seule de ses contrôles. */
export default function MesControlesPage() {
  const user = useAuthStore((s) => s.user);
  const voit = peutVoir(user, "mes_controles");

  const [controles, setControles] = useState<Controle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; interdit?: boolean }>();
  const [recherche, setRecherche] = useState("");
  const [filtreResultat, setFiltreResultat] = useState("");
  const [filtreVehicule, setFiltreVehicule] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [page, setPage] = useState(1);
  const [selection, setSelection] = useState<Controle | null>(null);

  const charger = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const reponse = await api<ApiList<Controle>>(controlesRoutes.mesControles);
      setControles(listFromResponse(reponse));
    } catch (e) {
      setControles([]);
      if (e instanceof ApiError && e.status === 403) {
        setError({ message: MESSAGE_ACCES_REFUSE, interdit: true });
      } else {
        setError({
          message: e instanceof Error ? e.message : "Impossible de charger vos contrôles.",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (voit) void Promise.resolve().then(charger);
  }, [voit, charger]);

  const optionsResultats = useMemo(() => {
    const presents = new Set(
      controles.map((c) => c.resultat as string).filter((valeur): valeur is string => !!valeur),
    );
    const keys = Object.keys(RESULTATS_CONTROLE) as (keyof typeof RESULTATS_CONTROLE)[];
    const connus = keys
      .filter((key) => presents.has(key))
      .map((key) => ({ value: key as string, label: RESULTATS_CONTROLE[key].label }));
    const inconnus = [...presents]
      .filter((valeur) => !(valeur in RESULTATS_CONTROLE))
      .map((valeur) => ({ value: valeur, label: valeur }));
    return [...connus, ...inconnus];
  }, [controles]);

  const optionsVehicules = useMemo(() => {
    const plaques = new Set<string>();
    for (const controle of controles) {
      const immatriculation = immatriculationControle(controle);
      if (immatriculation) plaques.add(immatriculation);
    }
    return [...plaques]
      .sort((a, b) => a.localeCompare(b, "fr"))
      .map((plaque) => ({ value: plaque, label: plaque }));
  }, [controles]);

  const filtresActifs =
    recherche.trim() !== "" || filtreResultat !== "" || filtreVehicule !== "";

  const controlesFiltres = useMemo(() => {
    const q = normaliser(recherche);
    return controles.filter((controle) => {
      if (filtreResultat && String(controle.resultat) !== filtreResultat) return false;
      if (filtreVehicule && immatriculationControle(controle) !== filtreVehicule) return false;
      if (!q) return true;
      const texte = [
        controle.immatriculation,
        controle.vehicule_identifiant,
        controle.type_controle,
        libelleTypeControle(controle.type_controle),
        nomChauffeurControle(controle),
        controle.chauffeur_nom,
        controle.reference,
        controle.observations,
        controle.suites_donnees,
      ]
        .filter(Boolean)
        .join(" ");
      return normaliser(texte).includes(q);
    });
  }, [controles, recherche, filtreResultat, filtreVehicule]);

  const pageCount = Math.max(1, Math.ceil(controlesFiltres.length / TAILLE_PAGE));
  const pageCourante = Math.min(page, pageCount);
  const lignesPage = controlesFiltres.slice(
    (pageCourante - 1) * TAILLE_PAGE,
    pageCourante * TAILLE_PAGE,
  );

  const kpiResultats = useMemo(() => {
    if (loading || error) return [];
    const keys = Object.keys(RESULTATS_CONTROLE) as (keyof typeof RESULTATS_CONTROLE)[];
    return keys
      .map((key) => ({
        key,
        label: RESULTATS_CONTROLE[key].label,
        valeur: controles.filter((c) => c.resultat === key).length,
      }))
      .filter((item) => item.valeur > 0);
  }, [controles, loading, error]);

  function reinitialiser() {
    setRecherche("");
    setFiltreResultat("");
    setFiltreVehicule("");
    setResetKey((k) => k + 1);
    setPage(1);
  }

  if (!voit) {
    return (
      <div className="w-full min-w-0">
        <h1 className="page-title">Mes contrôles</h1>
        <p className="mt-0.5 text-sm text-text-muted">Suivez les contrôles de vos véhicules</p>
        <p className="alert-error mt-4 break-words" role="alert">
          {MESSAGE_ACCES_REFUSE}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-3">
      {/* En-tête compact : titre à gauche, KPI à droite sur PC, ligne compacte sur mobile */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="page-title">Mes contrôles</h1>
          <p className="mt-0.5 text-sm text-text-muted">Suivez les contrôles de vos véhicules</p>
        </div>
        {!loading && !error && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:flex-none sm:gap-2">
            <ChipKpi label="Total" valeur={String(controles.length)} />
            {kpiResultats.map((item) => (
              <ChipKpi key={item.key} label={item.label} valeur={String(item.valeur)} />
            ))}
          </div>
        )}
      </div>

      {error ? (
        error.interdit ? (
          <p className="alert-error break-words" role="alert">
            {error.message}
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <p className="alert-error min-w-0 flex-1 break-words" role="alert">
              {error.message}
            </p>
            <button
              type="button"
              onClick={() => void charger()}
              className="btn-secondary inline-flex min-h-11 shrink-0 items-center justify-center gap-2"
            >
              <RotateCcw className="size-4" />
              Réessayer
            </button>
          </div>
        )
      ) : loading && controles.length === 0 ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-[var(--radius-lg)]" />
          ))}
        </div>
      ) : (
        <>
          {/* Filtres compacts */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative min-w-0 flex-1 sm:min-w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={recherche}
                onChange={(e) => {
                  setRecherche(e.target.value);
                  setPage(1);
                }}
                placeholder="Rechercher (immat., type, chauffeur…)"
                aria-label="Rechercher un contrôle"
                className="input-field pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1 sm:items-center">
              {optionsResultats.length > 0 && (
                <div className="min-w-0 sm:w-40">
                  <SelectSearchable
                    key={`resultat-${resetKey}`}
                    name="filtre-resultat"
                    ariaLabel="Filtrer par résultat"
                    placeholder="Résultat"
                    options={optionsResultats}
                    defaultValue={filtreResultat}
                    onChange={(valeur) => {
                      setFiltreResultat(valeur);
                      setPage(1);
                    }}
                  />
                </div>
              )}
              {optionsVehicules.length > 0 && (
                <div className="min-w-0 sm:w-44">
                  <SelectSearchable
                    key={`vehicule-${resetKey}`}
                    name="filtre-vehicule"
                    ariaLabel="Filtrer par véhicule"
                    placeholder="Véhicule"
                    options={optionsVehicules}
                    defaultValue={filtreVehicule}
                    onChange={(valeur) => {
                      setFiltreVehicule(valeur);
                      setPage(1);
                    }}
                  />
                </div>
              )}
              {filtresActifs && (
                <button
                  type="button"
                  onClick={reinitialiser}
                  className="btn-ghost col-span-2 inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap px-3 py-2 text-sm sm:col-span-1 sm:min-h-0 sm:py-2"
                >
                  <RotateCcw className="size-4 shrink-0" />
                  Réinitialiser
                </button>
              )}
            </div>
          </div>

          {controles.length === 0 ? (
            <EtatVide icon={ClipboardCheck} phrase="Aucun contrôle pour le moment" />
          ) : controlesFiltres.length === 0 ? (
            <EtatVide
              icon={Search}
              phrase="Aucun contrôle ne correspond à vos filtres."
              action={
                <button
                  type="button"
                  onClick={reinitialiser}
                  className="btn-secondary inline-flex min-h-11 items-center justify-center gap-2"
                >
                  <RotateCcw className="size-4" />
                  Réinitialiser
                </button>
              }
            />
          ) : (
            <>
              {/* Liste : lignes structurées sur PC, cartes pleine largeur sur mobile */}
              <div className="card mobile-flat min-w-0 p-0">
                <div
                  className={`hidden border-b border-border bg-background px-6 py-4 text-xs font-semibold uppercase tracking-wider text-text-muted lg:grid ${GRILLE_PC} lg:items-center lg:gap-4`}
                >
                  <span>Date du contrôle</span>
                  <span>Véhicule</span>
                  <span>Type</span>
                  <span>Résultat</span>
                  <span>Suite à donner</span>
                  <span className="w-4" />
                </div>

                <ul className="space-y-3 p-3 lg:space-y-0 lg:p-0">
                  {lignesPage.map((controle) => {
                    const resultat = infosResultatControle(controle.resultat);
                    const type = libelleTypeControle(controle.type_controle) ?? "—";
                    const immatriculation = immatriculationControle(controle);
                    const identifiant = controle.vehicule_identifiant?.trim() || null;
                    const chauffeur = nomChauffeurControle(controle);
                    const suite = controle.suites_donnees?.trim() || null;
                    const titreVehicule = immatriculation ?? `Contrôle n°${controle.id}`;

                    return (
                      <li
                        key={controle.id}
                        className="rounded-[var(--radius-md)] border border-border bg-surface lg:rounded-none lg:border-0 lg:border-b lg:border-border lg:bg-transparent lg:last:border-b-0"
                      >
                        <button
                          type="button"
                          onClick={() => setSelection(controle)}
                          className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 p-4 text-left transition-colors hover:bg-background lg:items-center lg:gap-4 lg:px-6 lg:py-4 lg:hover:bg-background ${GRILLE_PC} lg:grid`}
                        >
                          {/* Date */}
                          <span className="col-start-1 row-start-1 min-w-0 whitespace-nowrap text-sm text-text-main lg:col-start-1 lg:row-start-1">
                            {formatDate(controle.date_controle)}
                          </span>

                          {/* Résultat en badge */}
                          <span className="col-start-2 row-start-1 justify-self-end lg:col-start-4 lg:row-start-1 lg:justify-self-start">
                            <StatusBadge tone={resultat.tone} label={resultat.label} />
                          </span>

                          {/* Véhicule */}
                          <span className="col-span-2 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
                            <span className="block break-words text-sm font-bold text-text-main">
                              {titreVehicule}
                            </span>
                            {identifiant && (
                              <code className="block break-all text-xs font-normal text-text-muted">
                                {identifiant}
                              </code>
                            )}
                          </span>

                          {/* Type */}
                          <span className="col-span-2 flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:block">
                            <span className="shrink-0 text-xs text-text-muted lg:hidden">
                              Type :
                            </span>
                            <span className="min-w-0 break-words font-medium text-text-main lg:font-normal">
                              {type}
                            </span>
                          </span>

                          {/* Chauffeur : ligne mobile */}
                          {chauffeur && (
                            <span className="col-span-2 flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm lg:hidden">
                              <span className="shrink-0 text-xs text-text-muted">
                                Chauffeur :
                              </span>
                              <span className="min-w-0 break-words font-medium text-text-main">
                                {chauffeur}
                              </span>
                            </span>
                          )}

                          {/* Suite à donner */}
                          <span className="col-span-2 flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm lg:col-span-1 lg:col-start-5 lg:row-start-1 lg:block">
                            <span className="shrink-0 text-xs text-text-muted lg:hidden">
                              Suite à donner :
                            </span>
                            <span
                              title={suite ?? undefined}
                              className={`min-w-0 break-words lg:block lg:truncate ${
                                suite ? "text-text-main" : "text-text-muted"
                              }`}
                            >
                              {suite ?? "—"}
                            </span>
                          </span>

                          {/* Chevron */}
                          <ChevronRight className="hidden size-4 shrink-0 text-text-muted lg:col-start-6 lg:row-start-1 lg:block" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <PaginationControles
                page={pageCourante}
                pageCount={pageCount}
                onChange={setPage}
              />
            </>
          )}
        </>
      )}

      {selection && (
        <DetailControle controle={selection} onFermer={() => setSelection(null)} />
      )}
    </div>
  );
}

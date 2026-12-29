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
import { api, ApiError, formatDate } from "@/lib/api";
import { controlesRoutes, documentsRoutes } from "@/lib/apiRoutes";
import { peutVoir } from "@/lib/espaces";
import {
  libelleStatutDocument,
  statutDocumentAffiche,
  type StatutDocumentAffiche,
} from "@/lib/documentStatus";
import { completion } from "@/lib/maFiche";
import {
  RESULTATS_CONTROLE,
  STATUTS_FICHE,
  type Controle,
  type Document,
} from "@/types";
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

function moisKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function pourcentage(part: number, total: number) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

const ORDRE_STATUTS_DOCUMENT: StatutDocumentAffiche[] = [
  "valide",
  "bientot_expire",
  "expire",
  "rejete",
  "remplace",
  "archive",
];

const RESULTATS_AFFICHES: { key: Controle["resultat"]; point: string }[] = [
  { key: "autorise", point: "bg-secondary" },
  { key: "a_renouveler", point: "bg-accent" },
  { key: "non_autorise", point: "bg-danger" },
  { key: "en_verification", point: "bg-text-muted" },
];

function AnneauKpi({ pct, indisponible }: { pct: number | null; indisponible: boolean }) {
  const rayon = 40;
  const circonference = 2 * Math.PI * rayon;
  const valeur = indisponible || pct === null ? 0 : Math.min(100, Math.max(0, pct));

  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 96 96" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="48" cy="48" r={rayon} fill="none" strokeWidth="8" className="stroke-border" />
        {!indisponible && pct !== null && (
          <circle
            cx="48"
            cy="48"
            r={rayon}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circonference}
            strokeDashoffset={circonference * (1 - valeur / 100)}
            className="stroke-primary transition-[stroke-dashoffset] duration-700"
          />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-text-main">
        {indisponible || pct === null ? "—" : `${valeur}%`}
      </span>
    </div>
  );
}

function CarteKpi({
  label,
  icon: Icon,
  total,
  pct,
  indisponible = false,
  ligne1,
  ligne2,
  texteBarre,
}: {
  label: string;
  icon: LucideIcon;
  total: number | null;
  pct: number | null;
  indisponible?: boolean;
  ligne1: string;
  ligne2: string;
  texteBarre: string;
}) {
  return (
    <section className="card mobile-flat p-0 sm:bg-primary/5 sm:p-6">
      <div className="flex items-center gap-5">
        <AnneauKpi pct={pct} indisponible={indisponible} />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
            <Icon className="size-4 shrink-0 text-primary" />
            {label}
          </p>
          <p className="mt-1 text-3xl font-bold text-text-main">
            {indisponible || total === null ? "—" : total}
          </p>
          <p className="mt-1 text-xs text-text-muted">{indisponible ? "—" : ligne1}</p>
          <p className="text-xs text-text-muted">{indisponible ? "—" : ligne2}</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="relative h-1.5 w-full rounded-lg bg-border">
          {!indisponible && pct !== null && (
            <>
              <div
                className={`h-full rounded-lg ${pct === 100 ? "bg-secondary" : "bg-primary"}`}
                style={{ width: `${pct}%` }}
              />
              <span
                className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-surface bg-primary"
                style={{ left: `${pct}%` }}
              />
            </>
          )}
        </div>
        <p className="mt-2 text-right text-xs text-text-muted">
          {indisponible ? "—" : texteBarre}
        </p>
      </div>
    </section>
  );
}

type PointGraphique = { x: number; y: number; valeur: number };

function cheminLisse(points: PointGraphique[]) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let chemin = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const precedent = points[i - 1] ?? points[i];
    const courant = points[i];
    const suivant = points[i + 1];
    const apres = points[i + 2] ?? suivant;
    const c1x = courant.x + (suivant.x - precedent.x) / 6;
    const c1y = courant.y + (suivant.y - precedent.y) / 6;
    const c2x = suivant.x - (apres.x - courant.x) / 6;
    const c2y = suivant.y - (apres.y - courant.y) / 6;
    chemin += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${suivant.x} ${suivant.y}`;
  }
  return chemin;
}

function GraphiqueAires({
  jours,
}: {
  jours: { cle: string; label: string; jour: number; valeur: number }[];
}) {
  const largeur = 700;
  const hauteur = 220;
  const margeX = 28;
  const margeHaut = 30;
  const margeBas = 18;
  const max = Math.max(1, ...jours.map((j) => j.valeur));
  const baseline = hauteur - margeBas;
  const points: PointGraphique[] = jours.map((jour, i) => {
    const x =
      jours.length > 1
        ? margeX + (i * (largeur - 2 * margeX)) / (jours.length - 1)
        : largeur / 2;
    const y =
      baseline - (jour.valeur / max) * (hauteur - margeHaut - margeBas);
    return { x, y, valeur: jour.valeur };
  });
  const ligne = cheminLisse(points);
  const aire =
    points.length > 0
      ? `${ligne} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z`
      : "";

  return (
    <div>
      <svg
        viewBox={`0 0 ${largeur} ${hauteur}`}
        className="h-56 w-full"
        role="img"
        aria-label="Contrôles par jour sur les 7 derniers jours"
      >
        {aire && <path d={aire} className="fill-primary/10" />}
        {ligne && (
          <path
            d={ligne}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="stroke-primary"
          />
        )}
        {points.map((point, i) => (
          <g key={jours[i].cle}>
            <circle cx={point.x} cy={point.y} r="11" className="fill-accent" />
            <text
              x={point.x}
              y={point.y + 4}
              textAnchor="middle"
              className="fill-on-accent text-[11px] font-bold"
            >
              {point.valeur}
            </text>
          </g>
        ))}
      </svg>

      <div className="grid grid-cols-7 border-t border-border pt-2">
        {jours.map((jour) => (
          <div key={jour.cle} className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-text-muted">
              {jour.label}
            </p>
            <p className="text-[10px] text-text-muted">{jour.jour}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniCalendrier({ date }: { date: Date }) {
  const annee = date.getFullYear();
  const mois = date.getMonth();
  const decalage = (new Date(annee, mois, 1).getDay() + 6) % 7;
  const nombreJours = new Date(annee, mois + 1, 0).getDate();
  const joursSemaine = ["LUN", "MAR", "MER", "JEU", "VEN", "SAM", "DIM"];
  const cellules: (number | null)[] = [
    ...Array.from({ length: decalage }, () => null),
    ...Array.from({ length: nombreJours }, (_, i) => i + 1),
  ];
  while (cellules.length % 7 !== 0) cellules.push(null);

  return (
    <aside className="w-full shrink-0 xl:w-64">
      <p className="text-center text-sm font-semibold capitalize text-text-main">
        {date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
      </p>
      <div className="mt-3 overflow-hidden rounded-md border border-border">
        <div className="grid grid-cols-7 bg-primary">
          {joursSemaine.map((jour) => (
            <span
              key={jour}
              className="py-2 text-center text-[9px] font-semibold text-on-terrain"
            >
              {jour}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 p-2">
          {cellules.map((jour, index) => {
            const aujourdhui = jour === date.getDate();
            return (
              <span
                key={index}
                className={`flex h-7 items-center justify-center rounded-md text-xs ${
                  jour === null
                    ? ""
                    : aujourdhui
                      ? "bg-accent font-bold text-on-accent"
                      : "text-text-main"
                }`}
              >
                {jour ?? ""}
              </span>
            );
          })}
        </div>
      </div>
    </aside>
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
  const [controles, setControles] = useState<Controle[]>([]);
  const [controlesStatut, setControlesStatut] = useState<number | null>(null);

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

  useEffect(() => {
    let annule = false;
    api<ApiList<Controle>>(controlesRoutes.mesControles)
      .then((reponse) => {
        if (annule) return;
        setControles(listFromResponse(reponse));
        setControlesStatut(200);
      })
      .catch((e) => {
        if (annule) return;
        setControles([]);
        setControlesStatut(e instanceof ApiError ? e.status : 0);
      });
    return () => {
      annule = true;
    };
  }, []);

  if (error) return <p className="alert-error">{error}</p>;
  if (!fiche) {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-5">
          <Skeleton className="h-80 xl:col-span-2" />
          <Skeleton className="h-80 xl:col-span-3" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  const { manquants, pct } = completion(fiche);
  const statut = STATUTS_FICHE[fiche.statut ?? "en_verification"];
  const maintenant = new Date();

  const pretVehicules = voitVehicules && !vehicules.loading && !vehicules.error;
  const pretChauffeurs = voitChauffeurs && !chauffeurs.loading && !chauffeurs.error;
  const pretDocuments = voitDocuments && documents !== null && !documentsError;
  const controlesCharges = controlesStatut === 200;
  const controlesDisponibles = controlesCharges;

  const totalVehicules = vehicules.items.length;
  const enRegle = vehicules.items.filter((v) => v.statut === "en_regle").length;
  const pctVehicules = pourcentage(enRegle, totalVehicules);

  const totalChauffeurs = chauffeurs.items.length;
  const actifs = chauffeurs.items.filter((c) => c.statut_professionnel === "actif").length;
  const pctChauffeurs = pourcentage(actifs, totalChauffeurs);

  const totalControles = controles.length;
  const controlesAutorises = controles.filter((c) => c.resultat === "autorise").length;
  const pctControles = pourcentage(controlesAutorises, totalControles);

  const comptesStatuts = new Map<StatutDocumentAffiche, number>();
  for (const document of documents ?? []) {
    const statutDocument = statutDocumentAffiche(document);
    comptesStatuts.set(statutDocument, (comptesStatuts.get(statutDocument) ?? 0) + 1);
  }
  const documentsEnAttente = comptesStatuts.get("en_attente") ?? 0;
  const autreStatut = ORDRE_STATUTS_DOCUMENT.filter(
    (statutDocument) => (comptesStatuts.get(statutDocument) ?? 0) > 0,
  ).sort(
    (a, b) =>
      (comptesStatuts.get(b) ?? 0) - (comptesStatuts.get(a) ?? 0) ||
      ORDRE_STATUTS_DOCUMENT.indexOf(a) - ORDRE_STATUTS_DOCUMENT.indexOf(b),
  )[0];
  const casesDocuments = pretDocuments && documents
    ? [
        { cle: "total", label: "TOTAL", valeur: documents.length },
        ...(documentsEnAttente > 0
          ? [{ cle: "en_attente", label: "EN ATTENTE DE VALIDATION", valeur: documentsEnAttente }]
          : []),
        ...(autreStatut
          ? [
              {
                cle: autreStatut,
                label: libelleStatutDocument(autreStatut).toUpperCase(),
                valeur: comptesStatuts.get(autreStatut) ?? 0,
              },
            ]
          : []),
      ]
    : [];

  const controlesParMois = Array.from({ length: 6 }, (_, index) => {
    const debut = new Date(maintenant.getFullYear(), maintenant.getMonth() - (5 - index), 1);
    const cle = moisKey(debut);
    const duMois = controles.filter((controle) => {
      const date = new Date(controle.date_controle);
      return !Number.isNaN(date.getTime()) && moisKey(date) === cle;
    });
    return {
      cle,
      label: debut.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "").toUpperCase(),
      total: duMois.length,
      segments: RESULTATS_AFFICHES.map((resultat) => ({
        ...resultat,
        total: duMois.filter((controle) => controle.resultat === resultat.key).length,
      })).filter((segment) => segment.total > 0),
    };
  });
  const maxParMois = Math.max(1, ...controlesParMois.map((mois) => mois.total));
  const resultatsPresents = RESULTATS_AFFICHES.filter((resultat) =>
    controles.some((controle) => controle.resultat === resultat.key),
  );

  const joursControles = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(
      maintenant.getFullYear(),
      maintenant.getMonth(),
      maintenant.getDate() - (6 - index),
    );
    const cle = dateKey(date);
    const valeur = controles.filter((controle) => {
      const dateControle = new Date(controle.date_controle);
      return !Number.isNaN(dateControle.getTime()) && dateKey(dateControle) === cle;
    }).length;
    return {
      cle,
      label: date.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "").toUpperCase(),
      jour: date.getDate(),
      valeur,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary">Tableau de bord</h1>
        <p className="mt-1 text-text-muted">Vue d&apos;ensemble de votre activité</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <CarteKpi
          label="Véhicules"
          icon={Car}
          total={pretVehicules ? totalVehicules : null}
          pct={pretVehicules ? pctVehicules : null}
          indisponible={!pretVehicules}
          ligne1="Véhicules enregistrés à votre nom"
          ligne2={`${enRegle} en règle sur ${totalVehicules}`}
          texteBarre={`${enRegle} en règle`}
        />
        <CarteKpi
          label="Chauffeurs"
          icon={Contact}
          total={pretChauffeurs ? totalChauffeurs : null}
          pct={pretChauffeurs ? pctChauffeurs : null}
          indisponible={!pretChauffeurs}
          ligne1="Chauffeurs rattachés à votre compte"
          ligne2={`${actifs} actif${actifs > 1 ? "s" : ""} sur ${totalChauffeurs}`}
          texteBarre={`${actifs} actif${actifs > 1 ? "s" : ""}`}
        />
        <CarteKpi
          label="Contrôles"
          icon={QrCode}
          total={controlesDisponibles ? totalControles : null}
          pct={controlesDisponibles ? pctControles : null}
          indisponible={!controlesDisponibles}
          ligne1="Contrôles sur vos véhicules et chauffeurs"
          ligne2={`${controlesAutorises} autorisé${controlesAutorises > 1 ? "s" : ""} sur ${totalControles}`}
          texteBarre={`${controlesAutorises} autorisé${controlesAutorises > 1 ? "s" : ""}`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <section className="card mobile-flat flex flex-col p-0 sm:p-6 xl:col-span-2">
          <h2 className="card-title">Documents</h2>

          {pretDocuments && casesDocuments.length > 0 ? (
            <div
              className={`mt-4 grid gap-3 ${
                casesDocuments.length === 1
                  ? "grid-cols-1"
                  : casesDocuments.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3"
              }`}
            >
              {casesDocuments.map((carte) => (
                <div key={carte.cle} className="flex flex-col gap-2">
                  <div className="flex h-20 items-center justify-center rounded-md border border-dashed border-border px-2 sm:bg-background/60">
                    <span className="text-2xl font-bold text-text-main">{carte.valeur}</span>
                  </div>
                  <span className="text-center text-[10px] font-semibold uppercase leading-tight tracking-wide text-text-muted">
                    {carte.label}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-text-muted">—</p>
          )}

          <div className="mt-6 border-t border-border pt-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="card-title">Profil complété</p>
                <p className="mt-2 text-3xl font-bold text-text-main">{pct} %</p>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <ClipboardList className="size-5" />
              </span>
            </div>

            <div className="mt-4 h-2.5 overflow-hidden rounded-lg bg-background">
              <div
                className={`h-full rounded-lg ${pct === 100 ? "bg-secondary" : "bg-accent"}`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <p className="mt-3 text-xs text-text-muted">
              {manquants.length === 0
                ? "Toutes vos informations sont renseignées."
                : `${manquants.length} information${manquants.length > 1 ? "s" : ""} à ajouter.`}
            </p>

            {manquants.length > 0 && (
              <Link
                href="/proprietaire/espace/profil"
                className="btn-primary mt-4 inline-flex items-center gap-2"
              >
                Compléter mon profil
              </Link>
            )}
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="card-title">Dossier</p>
                <div className="mt-2">
                  <StatusBadge tone={statut.tone} label={statut.label} />
                </div>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <ShieldCheck className="size-5" />
              </span>
            </div>
            <p className="mt-3 text-xs text-text-muted">
              Inscrit le {formatDate(fiche.created_at)}
            </p>
          </div>
        </section>

        <section className="card mobile-flat p-0 sm:p-6 xl:col-span-3">
          <h2 className="card-title">Contrôles par mois</h2>

          {controlesCharges ? (
            <div className="mt-6 flex flex-col gap-6 sm:flex-row">
              <div className="min-w-0 flex-1">
                <div className="flex h-44 items-end gap-3 border-b border-border">
                  {controlesParMois.map((mois) => {
                    const hauteur = (mois.total / maxParMois) * 100;
                    return (
                      <div key={mois.cle} className="flex h-full flex-1 flex-col justify-end">
                        <div
                          className="mx-auto flex w-8 max-w-full flex-col-reverse overflow-hidden rounded-md"
                          style={{ height: `${hauteur}%` }}
                        >
                          {mois.segments.map((segment) => (
                            <div
                              key={segment.key}
                              className={segment.point}
                              style={{ height: `${(segment.total / mois.total) * 100}%` }}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-3">
                  {controlesParMois.map((mois) => (
                    <span
                      key={mois.cle}
                      className="flex-1 text-center text-[10px] font-semibold uppercase text-text-muted"
                    >
                      {mois.label}
                    </span>
                  ))}
                </div>
              </div>

              <ul className="flex shrink-0 flex-col justify-center gap-3">
                {resultatsPresents.map((resultat) => (
                  <li
                    key={resultat.key}
                    className="flex items-center gap-2 text-xs text-text-muted"
                  >
                    <span className={`size-2.5 shrink-0 rounded-lg ${resultat.point}`} />
                    {RESULTATS_CONTROLE[resultat.key].label}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-6 text-sm text-text-muted">—</p>
          )}
        </section>
      </div>

      <section className="card mobile-flat p-0 sm:p-6">
        <h2 className="card-title">Contrôles par jour</h2>

        <div className="mt-6 flex flex-col gap-8 xl:flex-row">
          <div className="min-w-0 flex-1">
            {controlesCharges ? (
              <GraphiqueAires jours={joursControles} />
            ) : (
              <p className="text-sm text-text-muted">—</p>
            )}
          </div>
          <MiniCalendrier date={maintenant} />
        </div>
      </section>
    </div>
  );
}

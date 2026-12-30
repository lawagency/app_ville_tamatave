"use client";

import { use, useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  Car,
  Contact,
  FileCheck2,
  Fingerprint,
  Hash,
  History,
  Layers3,
  NotebookPen,
  Palette,
  Pencil,
  Phone,
  ShieldCheck,
  Signature,
  Siren,
  Tag,
  UserCog,
  UserMinus,
  UserRound,
  UserRoundPen,
  type LucideIcon,
} from "lucide-react";
import {
  BadgeTon,
  FicheSkeleton,
  HistoriqueStatuts,
  OngletsFiche,
  Resume,
  type OngletFiche,
} from "@/components/fiche/FicheElements";
import PhotoAgrandie from "@/components/PhotoAgrandie";
import Skeleton from "@/components/Skeleton";
import { DataTable, StatusDot } from "@/components/ui";
import { api, fichierUrl, formatDate } from "@/lib/api";
import { vehiculesRoutes, documentsRoutes } from "@/lib/apiRoutes";
import { afficherTelephone } from "@/lib/formats";
import { peutFaire, peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import {
  AUTORISATIONS_CIRCULATION,
  STATUTS_VEHICULE,
  VALIDATIONS,
  marqueModele,
  type AttributionChauffeur,
  type AutorisationCirculation,
  type HistoriqueStatutVehicule,
  type ProprieteVehicule,
  type StatutVehicule,
  type Vehicule,
} from "@/types";
import { useAuthStore, useVehiculesStore } from "@/stores";
import VehiculeFormModal from "./VehiculeFormModal";
import DocumentsAdministratifs from "@/components/documents/DocumentsAdministratifs";
import DocumentHistoryList from "@/components/documents/DocumentHistoryList";
import SectionRepliable from "@/components/fiche/SectionRepliable";
import {
  ACTIONS_STATUT_VEHICULE,
  AttribuerChauffeurModal,
  ChangerProprietaireModal,
  ChangerStatutVehiculeModal,
  routesVehicule,
  type EspaceVehicule,
} from "./VehiculeModals";
import VignetteVehicule from "./VignetteVehicule";

type Onglet = "informations" | "documents" | "historique" | "proprietaires" | "chauffeurs";
type Modale = "formulaire" | "proprietaire" | "chauffeur" | null;

const SOURCES: Record<ProprieteVehicule["source"], string> = {
  initiale: "Enregistrement",
  vente: "Vente",
  heritage: "Héritage",
  correction: "Correction",
};

function BadgeStatut({ statut }: { statut: StatutVehicule }) {
  const { label, tone } = STATUTS_VEHICULE[statut] ?? { label: statut, tone: "muted" };
  return <BadgeTon label={label} tone={tone} icon={ACTIONS_STATUT_VEHICULE[statut]?.icon} />;
}

/** « 12/03/2024 → aujourd'hui » */
const periode = (debut: string, fin: string | null) =>
  `${formatDate(debut)} → ${fin ? formatDate(fin) : "aujourd'hui"}`;

/** Historique chargé à l'ouverture de l'onglet (route de la mairie). */
function useHistorique<T>(url: string | null) {
  const [lignes, setLignes] = useState<T[] | null>(null);
  const [erreur, setErreur] = useState<string>();
  const charger = useCallback(() => {
    if (!url) return;
    api<T[]>(url)
      .then((l) => {
        setErreur(undefined);
        setLignes(l);
      })
      .catch((e: Error) => setErreur(e.message));
  }, [url]);
  useEffect(() => {
    charger();
  }, [charger]);
  return { lignes, erreur, charger };
}

/** Personne liée au véhicule dans le résumé : nom, détail, puis les actions en dessous. */
function Lie({
  nom,
  detail,
  href,
  icon: Icon,
  actions,
  vide,
}: {
  nom: string | null;
  detail?: string | null;
  href?: string;
  icon: LucideIcon;
  actions?: React.ReactNode;
  vide: string;
}) {
  return (
    <div className="min-w-0">
      {nom ? (
        <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold">
          <Icon className="size-4 shrink-0 text-text-muted" />
          {href ? (
            <Link href={href} className="break-words text-primary hover:underline">
              {nom}
            </Link>
          ) : (
            <span className="break-words">{nom}</span>
          )}
          {detail && <span className="font-normal text-text-muted">· {detail}</span>}
        </span>
      ) : (
        <span className="text-text-muted">{vide}</span>
      )}
      {actions && (
        <span className="mt-1.5 flex flex-wrap items-center gap-3">{actions}</span>
      )}
    </div>
  );
}

const boutonLien =
  "inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline";

/** Section de la fiche : carte sur PC, contenu directement sur la page sur mobile. */
function SectionFiche({
  titre,
  icon: Icon,
  className = "",
  children,
}: {
  titre: string;
  icon: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`card mobile-flat min-w-0 p-0 ${className}`}>
      <div className="flex items-center gap-2.5 sm:border-b sm:border-border sm:px-6 sm:py-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
        <h2 className="card-title min-w-0 break-words">{titre}</h2>
      </div>
      <div className="mt-4 sm:mt-0 sm:p-6">{children}</div>
    </section>
  );
}

/** Un champ distingué : icône à gauche, libellé en petit en haut, valeur en dessous. */
function ChampFiche({
  label,
  valeur,
  icon: Icon,
}: {
  label: string;
  valeur?: ReactNode;
  icon: LucideIcon;
}) {
  const vide = valeur === null || valeur === undefined || valeur === "";
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] leading-tight text-text-muted">{label}</p>
        <p className="mt-0.5 break-words text-sm text-text-main">
          {vide ? <span className="text-text-muted">Non renseigné</span> : valeur}
        </p>
      </div>
    </div>
  );
}

/**
 * Fiche d'un véhicule. `mairie` : tout (statut, propriétaire, historiques) ;
 * `proprietaire` : son véhicule, sa description et son chauffeur.
 */
export default function FicheVehicule({
  params,
  espace = "mairie",
}: {
  params: Promise<{ id: string }>;
  espace?: EspaceVehicule;
}) {
  const { id } = use(params);
  const mairie = espace === "mairie";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { chemin, store } = routesVehicule(espace);
  const retour = mairie ? "/admin/vehicules" : "/proprietaire/espace/vehicules";
  const voitDocuments = useAuthStore((s) => mairie && peutVoir(s.user, "documents"));

  const peutModifier = useAuthStore((s) =>
    mairie
      ? s.user?.role === "super_admin" || s.user?.permissions?.vehicules?.modifier === true
      : s.user?.permissions?.mes_vehicules?.modifier === true,
  );
  const peutSignalerVol = useAuthStore((s) => peutFaire(s.user, "vehicules", "signaler_vol"));

  const demande = searchParams.get("onglet");
  const onglet: Onglet =
    mairie &&
    (demande === "historique" ||
      demande === "proprietaires" ||
      demande === "chauffeurs" ||
      (demande === "documents" && voitDocuments))
      ? demande
      : "informations";

  const [fiche, setFiche] = useState<Vehicule | null>(null);
  const [erreur, setErreur] = useState<string>();
  const [modale, setModale] = useState<Modale>(null);
  const [nouveauStatut, setNouveauStatut] = useState<StatutVehicule | null>(null);
  const [photoCassee, setPhotoCassee] = useState(false);
  const action = useAction();

  const historique = useHistorique<HistoriqueStatutVehicule>(
    mairie ? vehiculesRoutes.historique(id) : null,
  );
  const proprietes = useHistorique<ProprieteVehicule>(
    mairie ? vehiculesRoutes.proprietes(id) : null,
  );
  const attributions = useHistorique<AttributionChauffeur>(
    mairie ? vehiculesRoutes.attributions(id) : null,
  );

  const charger = useCallback(
    () =>
      api<Vehicule>(`${chemin}/${id}`)
        .then(setFiche)
        .catch((e: Error) => setErreur(e.message)),
    [chemin, id],
  );

  useEffect(() => {
    charger();
  }, [charger]);

  function changerOnglet(o: string) {
    if (
      o !== "informations" &&
      o !== "documents" &&
      o !== "historique" &&
      o !== "proprietaires" &&
      o !== "chauffeurs"
    ) return;
    if (o === "documents" && !voitDocuments) return;
    router.replace(o === "informations" ? pathname : `${pathname}?onglet=${o}`, { scroll: false });
  }

  /** Après un changement : fiche à jour et historiques rechargés. */
  function apres(v: Vehicule) {
    setFiche(v);
    historique.charger();
    proprietes.charger();
    attributions.charger();
  }

  function changerAutorisation(autorisation: AutorisationCirculation) {
    return action.run(async () => {
      apres(
        await useVehiculesStore
          .getState()
          .update(Number(id), { autorisation_circulation: autorisation }),
      );
    }, `Autorisation de circuler : ${AUTORISATIONS_CIRCULATION[autorisation].label.toLowerCase()}`);
  }

  function retirerChauffeur() {
    return action.run(async () => {
      apres(await api<Vehicule>(`${chemin}/${id}/chauffeur`, "DELETE"));
      await store.getState().fetchAll({ force: true });
    }, "Le véhicule n'a plus de chauffeur");
  }

  function signalerVol() {
    return action.run(async () => {
      apres(await api<Vehicule>(vehiculesRoutes.signalerVol(id), "PATCH"));
      await store.getState().fetchAll({ force: true });
    }, "Véhicule signalé comme volé");
  }

  if (erreur) {
    return (
      <div className="space-y-4">
        <Link href={retour} className="btn-ghost inline-flex items-center gap-2">
          <ArrowLeft className="size-4" />
          Retour aux véhicules
        </Link>
        <p className="alert-error">{erreur}</p>
      </div>
    );
  }
  if (!fiche) return <FicheSkeleton />;

  const autorisation = AUTORISATIONS_CIRCULATION[fiche.autorisation_circulation];

  const ONGLETS: OngletFiche<string>[] = [
    { key: "informations", label: "Informations", icon: Car },
    {
      key: "documents",
      label: "Documents administratifs",
      icon: FileCheck2,
      bientot: !voitDocuments,
    },
    {
      key: "proprietaires",
      label: "Propriétaires",
      icon: UserRound,
      count: proprietes.lignes?.length,
    },
    { key: "chauffeurs", label: "Chauffeurs", icon: Contact, count: attributions.lignes?.length },
    { key: "historique", label: "Historique", icon: History, count: historique.lignes?.length },
  ];

  const photoUrl = fichierUrl(fiche.photo_chemin);
  // Pas de photo ou photo cassée : vignette avec l'icône voiture, sans agrandissement
  const vignette =
    photoUrl && !photoCassee ? (
      <PhotoAgrandie src={photoUrl} alt={fiche.immatriculation} forme="rectangle">
        <VignetteVehicule
          photo={photoUrl}
          className="w-20 sm:w-24"
          onErreur={() => setPhotoCassee(true)}
        />
      </PhotoAgrandie>
    ) : (
      <VignetteVehicule photo={null} className="w-20 sm:w-24" />
    );

  return (
    <div className="space-y-6">
      {/* En-tête : identité du véhicule, actions et résumé */}
      <section className="card mobile-flat min-w-0 p-0">
        <div className="sm:p-6">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-4">
            <Link
              href={retour}
              aria-label="Retour aux véhicules"
              title="Retour aux véhicules"
              className="col-start-1 row-start-1 shrink-0 justify-self-start rounded-[var(--radius-md)] p-2 text-text-muted transition-colors hover:bg-background hover:text-primary"
            >
              <ArrowLeft className="size-5" />
            </Link>

            {/* Vignette et identité : pleine largeur sur mobile, au centre sur PC */}
            <div className="col-span-2 row-start-2 flex min-w-0 items-center gap-3 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:gap-4">
              {vignette}
              <div className="min-w-0 flex-1">
                <h1 className="flex flex-wrap items-baseline gap-x-3 text-xl font-bold text-text-main sm:text-2xl">
                  <span className="break-all font-mono tracking-wide sm:break-normal">
                    {fiche.immatriculation}
                  </span>
                  {fiche.nom && (
                    <span className="break-words text-base text-text-muted sm:text-lg">
                      « {fiche.nom} »
                    </span>
                  )}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted">
                  <code className="break-all font-mono font-semibold text-primary sm:break-normal">
                    {fiche.identifiant}
                  </code>
                  {fiche.type_nom && (
                    <span className="break-words">
                      {fiche.type_nom}
                      {fiche.categorie_nom && ` · ${fiche.categorie_nom}`}
                    </span>
                  )}
                  {marqueModele(fiche) && (
                    <span className="break-words">{marqueModele(fiche)}</span>
                  )}
                </p>
              </div>
            </div>

            {/* Actions : Modifier en haut à droite sur mobile, Signaler en dessous ; côte à côte sur PC */}
            <div className="contents sm:col-start-3 sm:row-start-1 sm:flex sm:items-center sm:justify-self-end sm:gap-2">
              {mairie && peutModifier && (
                <>
                  <label className="sr-only" htmlFor="statut-vehicule">
                    Statut du véhicule
                  </label>
                  <select
                    id="statut-vehicule"
                    value={fiche.statut}
                    // Le statut ne change qu'après la justification : la liste reste sur l'actuel
                    onChange={(e) => setNouveauStatut(e.target.value as StatutVehicule)}
                    className="input-field col-span-2 font-semibold text-primary sm:col-span-1 sm:w-auto sm:min-w-52"
                  >
                    {(Object.keys(STATUTS_VEHICULE) as StatutVehicule[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUTS_VEHICULE[s].label}
                      </option>
                    ))}
                  </select>
                </>
              )}
              {(mairie ? peutSignalerVol : peutModifier) && !fiche.est_vole && (
                <button
                  onClick={signalerVol}
                  disabled={action.pending}
                  className="col-span-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-danger px-4 py-2 font-semibold text-danger transition-colors hover:bg-danger hover:text-white disabled:opacity-60 sm:col-span-1 sm:min-h-0 sm:w-auto"
                >
                  <Siren className="size-4 shrink-0" />
                  Signaler comme volé
                </button>
              )}
              {peutModifier && (
                <button
                  onClick={() => setModale("formulaire")}
                  className="btn-ghost col-start-2 row-start-1 inline-flex items-center justify-center gap-2 justify-self-end sm:col-start-auto sm:row-start-auto"
                >
                  <Pencil className="size-4" />
                  Modifier
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Résumé : un seul trait, puis statut, autorisation, propriétaire, chauffeur */}
        <dl className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2 sm:gap-6 sm:px-6 sm:py-4 lg:grid-cols-4">
          <Resume label="Statut">
            <div className="flex flex-wrap items-center gap-2">
              <BadgeStatut statut={fiche.statut} />
              {fiche.est_vole && <BadgeTon label="Volé" tone="danger" icon={Siren} />}
            </div>
          </Resume>
          <Resume label="Autorisation de circuler">
            {mairie && peutModifier ? (
              <select
                aria-label="Autorisation de circuler"
                value={fiche.autorisation_circulation}
                disabled={action.pending}
                onChange={(e) => changerAutorisation(e.target.value as AutorisationCirculation)}
                className="rounded-md border border-border bg-surface px-2 py-1 text-sm font-semibold"
              >
                {(Object.keys(AUTORISATIONS_CIRCULATION) as AutorisationCirculation[]).map((a) => (
                  <option key={a} value={a}>
                    {AUTORISATIONS_CIRCULATION[a].label}
                  </option>
                ))}
              </select>
            ) : (
              <BadgeTon label={autorisation.label} tone={autorisation.tone} icon={ShieldCheck} />
            )}
          </Resume>
          <Resume label="Propriétaire">
            {mairie ? (
              <Lie
                nom={fiche.proprietaire_nom}
                detail={fiche.proprietaire_identifiant}
                href={
                  fiche.proprietaire_actuel_id
                    ? `/admin/proprietaires/${fiche.proprietaire_actuel_id}`
                    : undefined
                }
                icon={UserRound}
                vide="Aucun"
                actions={
                  peutModifier && (
                    <button onClick={() => setModale("proprietaire")} className={boutonLien}>
                      <UserRoundPen className="size-3.5" />
                      {fiche.proprietaire_actuel_id ? "Changer" : "Attribuer"}
                    </button>
                  )
                }
              />
            ) : (
              <span className="font-semibold">Vous</span>
            )}
          </Resume>
          <Resume label="Chauffeur">
            <Lie
              nom={fiche.chauffeur_nom}
              detail={fiche.chauffeur_type_nom}
              href={
                fiche.chauffeur_actuel_id
                  ? mairie
                    ? `/admin/chauffeurs/${fiche.chauffeur_actuel_id}`
                    : `/proprietaire/espace/chauffeurs/${fiche.chauffeur_actuel_id}`
                  : undefined
              }
              icon={Contact}
              vide="Aucun"
              actions={
                peutModifier && (
                  <>
                    <button onClick={() => setModale("chauffeur")} className={boutonLien}>
                      <UserCog className="size-3.5" />
                      {fiche.chauffeur_actuel_id ? "Changer" : "Attribuer"}
                    </button>
                    {fiche.chauffeur_actuel_id && (
                      <button
                        onClick={retirerChauffeur}
                        disabled={action.pending}
                        className={`${boutonLien} text-danger`}
                      >
                        <UserMinus className="size-3.5" />
                        Retirer
                      </button>
                    )}
                  </>
                )
              }
            />
          </Resume>
        </dl>
      </section>

      {mairie && <OngletsFiche onglets={ONGLETS} value={onglet} onChange={changerOnglet} />}

      {onglet === "informations" && (
        <div className="grid gap-0 sm:gap-6 lg:grid-cols-2">
          <SectionFiche
            titre="Caractéristiques"
            icon={Car}
            className="max-sm:border-t max-sm:border-border max-sm:pt-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <ChampFiche
                label="Immatriculation"
                valeur={fiche.immatriculation}
                icon={Hash}
              />
              <ChampFiche label="Nom du véhicule" valeur={fiche.nom} icon={Signature} />
              <ChampFiche label="Type" valeur={fiche.type_nom} icon={Tag} />
              <ChampFiche label="Catégorie" valeur={fiche.categorie_nom} icon={Layers3} />
              <ChampFiche label="Marque et modèle" valeur={marqueModele(fiche)} icon={Car} />
              <ChampFiche label="Couleur" valeur={fiche.couleur} icon={Palette} />
              <ChampFiche
                label="Numéro de châssis"
                valeur={fiche.numero_chassis}
                icon={Fingerprint}
              />
              <ChampFiche
                label="1re mise en circulation"
                valeur={
                  fiche.date_premiere_circulation && formatDate(fiche.date_premiere_circulation)
                }
                icon={Calendar}
              />
              <ChampFiche
                label="Enregistré le"
                valeur={formatDate(fiche.date_enregistrement ?? fiche.created_at)}
                icon={CalendarDays}
              />
            </div>
          </SectionFiche>

          <div className="flex flex-col gap-6 max-sm:mt-6 max-sm:border-t max-sm:border-border max-sm:pt-5">
            <SectionFiche titre="Propriétaire et chauffeur" icon={UserRound}>
              <div className="grid gap-4 sm:grid-cols-2">
                <ChampFiche
                  label="Propriétaire"
                  valeur={mairie ? fiche.proprietaire_nom : "Vous"}
                  icon={UserRound}
                />
                <ChampFiche
                  label="Téléphone"
                  valeur={mairie ? afficherTelephone(fiche.proprietaire_telephone) : null}
                  icon={Phone}
                />
                <ChampFiche label="Chauffeur" valeur={fiche.chauffeur_nom} icon={Contact} />
                <ChampFiche
                  label="Téléphone du chauffeur"
                  valeur={afficherTelephone(fiche.chauffeur_telephone)}
                  icon={Phone}
                />
              </div>
            </SectionFiche>

            <SectionFiche
              titre="Notes"
              icon={NotebookPen}
              className="lg:flex lg:flex-1 lg:flex-col"
            >
              <p
                className={`whitespace-pre-line break-words text-sm ${
                  fiche.notes ? "text-text-main" : "text-text-muted"
                }`}
              >
                {fiche.notes || "Non renseigné"}
              </p>
            </SectionFiche>
          </div>
        </div>
      )}

      {onglet === "documents" && mairie && (
        <DocumentsAdministratifs
          cible="vehicule"
          entityId={fiche.id}
          entityIdentifiant={fiche.identifiant}
        />
      )}

      {onglet === "historique" && (
        <div className="space-y-4">
          {voitDocuments && (
            <SectionRepliable titre="Historique des documents" icon={FileCheck2}>
              <DocumentHistoryList endpoint={documentsRoutes.historiqueEntite("vehicule", fiche.id)} />
            </SectionRepliable>
          )}
          <HistoriqueStatuts
            historique={historique.lignes}
            erreur={historique.erreur}
            badge={(s) => <BadgeStatut statut={s} />}
            tonDe={(s) => STATUTS_VEHICULE[s]?.tone ?? "muted"}
            vide={`Le véhicule est « ${STATUTS_VEHICULE[fiche.statut].label.toLowerCase()} » depuis son enregistrement.`}
            repliable
          />
        </div>
      )}

      {onglet === "proprietaires" &&
        (proprietes.erreur ? (
          <p className="alert-error">{proprietes.erreur}</p>
        ) : !proprietes.lignes ? (
          <Skeleton className="h-40" />
        ) : (
          <DataTable
            rows={proprietes.lignes}
            columns={[
              {
                label: "Propriétaire",
                render: (p) => (
                  <Link
                    href={`/admin/proprietaires/${p.proprietaire_id}`}
                    className="font-medium hover:text-primary hover:underline"
                  >
                    {p.proprietaire_nom}{" "}
                    <span className="font-mono text-xs text-text-muted">
                      {p.proprietaire_identifiant}
                    </span>
                  </Link>
                ),
              },
              { label: "Période", render: (p) => periode(p.date_debut, p.date_fin) },
              { label: "Origine", render: (p) => SOURCES[p.source] ?? p.source },
              {
                label: "Validation",
                render: (p) => {
                  const { label, tone } = VALIDATIONS[p.statut_validation];
                  return <StatusDot tone={tone} label={label} />;
                },
              },
              { label: "Validé par", render: (p) => p.valide_par_nom ?? "—" },
              {
                label: "",
                align: "right",
                render: (p) => (p.actif ? <BadgeTon label="Actuel" tone="success" /> : null),
              },
            ]}
          />
        ))}

      {onglet === "chauffeurs" &&
        (attributions.erreur ? (
          <p className="alert-error">{attributions.erreur}</p>
        ) : !attributions.lignes ? (
          <Skeleton className="h-40" />
        ) : (
          <DataTable
            rows={attributions.lignes}
            columns={[
              {
                label: "Chauffeur",
                render: (a) => (
                  <Link
                    href={`/admin/chauffeurs/${a.chauffeur_id}`}
                    className="font-medium hover:text-primary hover:underline"
                  >
                    {a.chauffeur_nom}{" "}
                    <span className="font-mono text-xs text-text-muted">
                      {a.chauffeur_identifiant}
                    </span>
                  </Link>
                ),
              },
              { label: "Type de chauffeur", render: (a) => a.chauffeur_type_nom ?? "—" },
              { label: "Période", render: (a) => periode(a.date_debut, a.date_fin) },
              {
                label: "Validation",
                render: (a) => {
                  const { label, tone } = VALIDATIONS[a.statut_validation];
                  return <StatusDot tone={tone} label={label} />;
                },
              },
              { label: "Validé par", render: (a) => a.valide_par_nom ?? "—" },
              {
                label: "",
                align: "right",
                render: (a) => (a.actif ? <BadgeTon label="Actuel" tone="success" /> : null),
              },
            ]}
          />
        ))}

      {modale === "formulaire" && (
        <VehiculeFormModal
          vehicule={fiche}
          espace={espace}
          onClose={() => setModale(null)}
          // La réponse de la photo ne contient pas les jointures : on relit la fiche
          onSaved={() => charger()}
        />
      )}
      {modale === "proprietaire" && (
        <ChangerProprietaireModal vehicule={fiche} onClose={() => setModale(null)} onDone={apres} />
      )}
      {modale === "chauffeur" && (
        <AttribuerChauffeurModal
          vehicule={fiche}
          espace={espace}
          onClose={() => setModale(null)}
          onDone={apres}
        />
      )}
      {nouveauStatut && nouveauStatut !== fiche.statut && (
        <ChangerStatutVehiculeModal
          vehicule={fiche}
          statut={nouveauStatut}
          onClose={() => setNouveauStatut(null)}
          onDone={apres}
        />
      )}
    </div>
  );
}

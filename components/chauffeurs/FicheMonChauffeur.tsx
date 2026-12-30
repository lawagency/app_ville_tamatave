"use client";

import { use, useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Car,
  FileCheck2,
  IdCard,
  Mail,
  MapPin,
  NotebookPen,
  Pencil,
  Phone,
  PhoneCall,
  ShieldBan,
  Tag,
  UserMinus,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  BadgeTon,
  FicheSkeleton,
  OngletsFiche,
  Resume,
} from "@/components/fiche/FicheElements";
import { ConfirmDialog } from "@/components/Modal";
import PhotoAgrandie from "@/components/PhotoAgrandie";
import { api, fichierUrl, formatDate } from "@/lib/api";
import { chauffeursRoutes, documentsRoutes } from "@/lib/apiRoutes";
import { afficherTelephone, formaterCin } from "@/lib/formats";
import { useAction } from "@/lib/useAction";
import {
  STATUTS_CHAUFFEUR,
  type Chauffeur,
  type Document,
  type TypeDocument,
} from "@/types";
import { useAuthStore, useMesChauffeursStore } from "@/stores";
import AvatarChauffeur from "./AvatarChauffeur";
import ChauffeurFormModal from "./ChauffeurFormModal";
import { ACTIONS_STATUT_CHAUFFEUR, nomChauffeur } from "./ChauffeurStatutModals";
import SituationChauffeur from "./SituationChauffeur";
import DocumentsAdministratifs from "@/components/documents/DocumentsAdministratifs";

type ApiList<T> = T[] | { data?: T[] };

function listFromResponse<T>(response: ApiList<T>): T[] {
  return Array.isArray(response) ? response : response.data ?? [];
}

const RETOUR = "/proprietaire/espace/chauffeurs";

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

/** Fiche d'un chauffeur du propriétaire connecté (espace propriétaire). */
export default function FicheMonChauffeur({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const droits = useAuthStore((s) => s.user?.permissions?.mes_chauffeurs);
  const [fiche, setFiche] = useState<Chauffeur | null>(null);
  const [erreur, setErreur] = useState<string>();
  const [edition, setEdition] = useState(false);
  const [retrait, setRetrait] = useState(false);
  const [photoCassee, setPhotoCassee] = useState(false);
  const [onglet, setOnglet] = useState<"informations" | "documents">("informations");
  const [documents, setDocuments] = useState<Document[]>([]);
  const [typesDocuments, setTypesDocuments] = useState<TypeDocument[]>([]);
  const [chargementDocuments, setChargementDocuments] = useState(false);
  const [documentsCharges, setDocumentsCharges] = useState(false);
  const [erreurDocuments, setErreurDocuments] = useState<string>();
  const action = useAction();

  const charger = useCallback(
    () =>
      api<Chauffeur>(chauffeursRoutes.mesChauffeursDetail(id))
        .then(setFiche)
        .catch((e: Error) => setErreur(e.message)),
    [id],
  );

  const chargerDocuments = useCallback(async () => {
    setChargementDocuments(true);
    setErreurDocuments(undefined);
    try {
      const [documentsResponse, typesResponse] = await Promise.all([
        api<ApiList<Document>>(documentsRoutes.mesChauffeurDocuments(id)),
        api<ApiList<TypeDocument>>(documentsRoutes.mesDocumentsTypes),
      ]);
      setDocuments(listFromResponse(documentsResponse));
      setTypesDocuments(listFromResponse(typesResponse));
    } catch (e) {
      setErreurDocuments(
        e instanceof Error ? e.message : "Impossible de charger les documents du chauffeur.",
      );
      setDocuments([]);
      setTypesDocuments([]);
    } finally {
      setChargementDocuments(false);
      setDocumentsCharges(true);
    }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(charger);
  }, [charger]);

  async function onRetrait() {
    if (!fiche) return;
    const ok = await action.run(
      () => useMesChauffeursStore.getState().remove(fiche.id),
      `${nomChauffeur(fiche)} retiré de vos chauffeurs`,
    );
    if (ok) router.replace(RETOUR);
  }

  if (erreur) {
    return (
      <div className="space-y-4">
        <Link href={RETOUR} className="btn-ghost inline-flex items-center gap-2">
          <ArrowLeft className="size-4" />
          Retour à mes chauffeurs
        </Link>
        <p className="alert-error">{erreur}</p>
      </div>
    );
  }
  if (!fiche) return <FicheSkeleton />;

  const nom = nomChauffeur(fiche);
  const statut = STATUTS_CHAUFFEUR[fiche.statut];
  const photoUrl = fichierUrl(fiche.photo_chemin);
  const telephoneClair = fiche.telephone?.replace(/\s/g, "");
  // Pas de photo ou photo cassée : l'avatar en initiales, sans bouton d'agrandissement
  const avatar =
    photoUrl && !photoCassee ? (
      <PhotoAgrandie src={photoUrl} alt={nom}>
        <AvatarChauffeur
          nom={nom}
          photo={photoUrl}
          className="size-16 text-xl"
          onErreur={() => setPhotoCassee(true)}
        />
      </PhotoAgrandie>
    ) : (
      <AvatarChauffeur nom={nom} photo={null} className="size-16 text-xl" />
    );

  return (
    <div className="space-y-6">
      {fiche.est_blackliste && (
        <div className="alert-error flex items-start gap-3">
          <ShieldBan className="mt-0.5 size-5 shrink-0" />
          <div className="min-w-0">
            <p className="font-bold">
              Mis sur liste noire par la mairie
              {fiche.date_blacklist && ` le ${formatDate(fiche.date_blacklist)}`}
            </p>
            {fiche.raison_blacklist && (
              <p className="mt-1 whitespace-pre-line text-sm">{fiche.raison_blacklist}</p>
            )}
            <p className="mt-1 text-sm">
              Il ne peut pas être remis en service. Contactez la mairie.
            </p>
          </div>
        </div>
      )}

      {/* En-tête : identité, actions et résumé */}
      <section className="card mobile-flat min-w-0 p-0">
        <div className="sm:p-6">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <Link
              href={RETOUR}
              aria-label="Retour à mes chauffeurs"
              title="Retour à mes chauffeurs"
              className="shrink-0 rounded-[var(--radius-md)] p-2 text-text-muted transition-colors hover:bg-background hover:text-primary"
            >
              <ArrowLeft className="size-5" />
            </Link>

            {/* Mobile : toute la largeur ; PC : prend l'espace restant */}
            <div className="order-3 flex w-full min-w-0 items-center gap-3 sm:order-none sm:w-auto sm:flex-1 sm:gap-4">
              {avatar}
              <div className="min-w-0 flex-1">
                <h1 className="break-words text-xl font-bold text-text-main sm:text-2xl">{nom}</h1>
                <div className="mt-1 flex flex-col gap-1 text-sm text-text-muted sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
                  <code className="break-all font-mono font-semibold text-primary sm:break-normal">
                    {fiche.identifiant}
                  </code>
                  {fiche.type_chauffeur_nom && (
                    <span className="break-words">
                      {fiche.type_chauffeur_nom}
                      {fiche.type_vehicule_nom ? ` · ${fiche.type_vehicule_nom}` : ""}
                    </span>
                  )}
                  <span>Ajouté le {formatDate(fiche.date_enregistrement ?? fiche.created_at)}</span>
                </div>
              </div>
            </div>

            <div className="order-2 ml-auto flex shrink-0 items-center gap-2 sm:order-none sm:ml-0">
              {droits?.modifier && (
                <button
                  onClick={() => setEdition(true)}
                  className="btn-ghost inline-flex items-center gap-2"
                >
                  <Pencil className="size-4" />
                  Modifier
                </button>
              )}
              {droits?.supprimer && (
                <button
                  onClick={() => setRetrait(true)}
                  title="Retirer de mes chauffeurs"
                  aria-label="Retirer de mes chauffeurs"
                  className="btn-ghost px-3 text-danger"
                >
                  <UserMinus className="size-4" />
                </button>
              )}
            </div>
          </div>

          {/* Résumé : fiche (mairie), situation (propriétaire), contact */}
          <dl className="mt-4 grid divide-y divide-border border-t border-border sm:mt-6 sm:grid-cols-3 sm:gap-6 sm:divide-y-0">
            <Resume className="py-3 sm:py-0" label="Fiche (mairie)">
              <BadgeTon
                label={statut.label}
                tone={statut.tone}
                icon={ACTIONS_STATUT_CHAUFFEUR[fiche.statut].icon}
              />
            </Resume>
            <Resume className="py-3 sm:py-0" label="Situation">
              <SituationChauffeur
                chauffeur={fiche}
                modifiable={droits?.modifier === true}
                onChange={setFiche}
              />
            </Resume>
            <Resume className="py-3 sm:py-0" label="Téléphone">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="break-words font-semibold">
                  {afficherTelephone(fiche.telephone) || (
                    <span className="font-normal text-text-muted">Non renseigné</span>
                  )}
                </span>
                {telephoneClair && (
                  <a
                    href={`tel:${telephoneClair}`}
                    aria-label={`Appeler ${nom}`}
                    title={`Appeler ${nom}`}
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface text-primary transition-colors hover:border-primary"
                  >
                    <PhoneCall className="size-4" />
                  </a>
                )}
              </div>
            </Resume>
          </dl>
        </div>
      </section>

      <OngletsFiche
        repartir
        onglets={[
          { key: "informations", label: "Informations", icon: UserRound },
          { key: "documents", label: "Documents administratifs", icon: FileCheck2 },
        ]}
        value={onglet}
        onChange={(nouvelOnglet) => {
          setOnglet(nouvelOnglet);
          if (nouvelOnglet === "documents" && !documentsCharges) {
            void chargerDocuments();
          }
        }}
      />

      {onglet === "documents" ? (
        <DocumentsAdministratifs
          cible="chauffeur"
          entityId={fiche.id}
          entityIdentifiant={fiche.identifiant}
          numeroIdentite={fiche.cin}
          documentsDisponibles={documents}
          typesDisponibles={typesDocuments}
          chargementExterne={chargementDocuments}
          erreurExterne={erreurDocuments}
          soumissionProprietaire
          onSaved={chargerDocuments}
        />
      ) : (
        <div className="grid gap-0 sm:gap-6 lg:grid-cols-2 lg:items-start">
          <SectionFiche
            titre="Identité"
            icon={UserRound}
            className="lg:col-start-1 lg:row-start-1"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <ChampFiche label="Nom" valeur={fiche.nom.toUpperCase()} icon={UserRound} />
              <ChampFiche label="Prénom" valeur={fiche.prenom} icon={UserRound} />
              <ChampFiche label="CIN" valeur={formaterCin(fiche.cin)} icon={IdCard} />
              <ChampFiche
                label="Date de naissance"
                valeur={fiche.date_naissance && formatDate(fiche.date_naissance)}
                icon={CalendarDays}
              />
              <ChampFiche
                label="Lieu de naissance"
                valeur={fiche.lieu_naissance}
                icon={MapPin}
              />
            </div>
          </SectionFiche>

          <SectionFiche
            titre="Conduite et contact"
            icon={Phone}
            className="max-sm:mt-6 max-sm:border-t max-sm:border-border max-sm:pt-5 lg:col-start-2 lg:row-start-1"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <ChampFiche label="Type de chauffeur" valeur={fiche.type_chauffeur_nom} icon={Tag} />
              {/* Type de véhicule du type de chauffeur, pas un véhicule attribué */}
              <ChampFiche label="Type de véhicule" valeur={fiche.type_vehicule_nom} icon={Car} />
              <ChampFiche label="Téléphone" valeur={afficherTelephone(fiche.telephone)} icon={Phone} />
              <ChampFiche label="Email" valeur={fiche.email} icon={Mail} />
              <ChampFiche label="Adresse" valeur={fiche.adresse} icon={MapPin} />
            </div>
          </SectionFiche>

          <SectionFiche
            titre="Notes"
            icon={NotebookPen}
            className="max-sm:mt-6 max-sm:border-t max-sm:border-border max-sm:pt-5 lg:col-start-1 lg:row-start-2"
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
      )}

      {edition && (
        <ChauffeurFormModal
          espace="proprietaire"
          chauffeur={fiche}
          onClose={() => setEdition(false)}
          // La réponse de la photo ne contient pas les jointures : on relit la fiche
          onSaved={() => charger()}
        />
      )}

      <ConfirmDialog
        open={retrait}
        title="Retirer le chauffeur"
        message={
          <>
            Retirer <strong>{nom}</strong> de vos chauffeurs ? Sa fiche reste enregistrée à la
            mairie.
          </>
        }
        onConfirm={onRetrait}
        onClose={() => setRetrait(false)}
      />
    </div>
  );
}

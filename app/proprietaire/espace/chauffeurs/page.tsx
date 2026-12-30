"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Eye, Info, Pencil, Phone, PhoneCall, Plus, UserMinus, UserRound } from "lucide-react";
import ChauffeurFormModal from "@/components/chauffeurs/ChauffeurFormModal";
import { nomChauffeur } from "@/components/chauffeurs/ChauffeurStatutModals";
import AvatarChauffeur from "@/components/chauffeurs/AvatarChauffeur";
import SituationChauffeur from "@/components/chauffeurs/SituationChauffeur";
import { ConfirmDialog } from "@/components/Modal";
import Skeleton from "@/components/Skeleton";
import { RowActions, StatusBadge } from "@/components/ui";
import { fichierUrl } from "@/lib/api";
import { peutVoir } from "@/lib/espaces";
import { afficherTelephone } from "@/lib/formats";
import { useAction } from "@/lib/useAction";
import { STATUTS_CHAUFFEUR, type Chauffeur } from "@/types";
import { useAuthStore, useMesChauffeursStore } from "@/stores";

/** Colonnes PC : Chauffeur, Type, Téléphone, Fiche, Situation, Actions. */
const GRILLE_PC =
  "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1.5fr)_auto]";

/** Chauffeurs du propriétaire : il les ajoute, les modifie et gère leur situation de travail. */
export default function MesChauffeursPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const chauffeurs = useMesChauffeursStore();
  const droits = user?.permissions?.mes_chauffeurs;
  const voit = peutVoir(user, "mes_chauffeurs");
  const [formulaire, setFormulaire] = useState<{ chauffeur: Chauffeur | null } | null>(null);
  const [retrait, setRetrait] = useState<Chauffeur | null>(null);
  const action = useAction();

  useEffect(() => {
    if (voit) useMesChauffeursStore.getState().fetchAll();
  }, [voit]);

  const ficheDe = (c: Chauffeur) => `/proprietaire/espace/chauffeurs/${c.id}`;

  async function onRetrait() {
    if (!retrait) return;
    const ok = await action.run(
      () => chauffeurs.remove(retrait.id),
      `${nomChauffeur(retrait)} retiré de vos chauffeurs`,
    );
    if (ok) setRetrait(null);
  }

  if (!voit) {
    return (
      <p className="alert-info">
        La gestion de vos chauffeurs n&apos;est pas ouverte pour votre compte. Contactez la mairie.
      </p>
    );
  }

  const boutonAjouter = droits?.creer && (
    <button
      onClick={() => setFormulaire({ chauffeur: null })}
      className="btn-primary flex w-full items-center justify-center gap-2 lg:w-auto"
    >
      <Plus className="size-4 shrink-0" />
      Ajouter un chauffeur
    </button>
  );

  const vide = !chauffeurs.loading && !chauffeurs.error && chauffeurs.items.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-primary">Mes chauffeurs</h1>
          <p className="mt-1 text-text-muted">
            Les chauffeurs que vous employez. Chaque fiche est vérifiée par la mairie.
          </p>
        </div>
        {boutonAjouter}
      </div>

      <div className="card mobile-flat min-w-0 overflow-visible p-0">
        {chauffeurs.error ? (
          <p className="alert-error sm:m-6">{chauffeurs.error}</p>
        ) : vide ? (
          <div className="flex flex-col items-center gap-3 px-4 py-12 text-center lg:px-6">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-accent/20 text-text-main">
              <UserRound className="size-6" />
            </span>
            <p className="text-sm text-text-muted">
              Vous n&apos;avez encore ajouté aucun chauffeur.
            </p>
            {boutonAjouter}
          </div>
        ) : (
          <>
            {/* En-tête des colonnes : PC uniquement */}
            <div
              className={`hidden border-b border-border bg-background px-6 py-4 text-xs font-semibold uppercase tracking-wider text-text-muted lg:grid ${GRILLE_PC} lg:items-center lg:gap-4`}
            >
              <span>Chauffeur</span>
              <span>Type</span>
              <span>Téléphone</span>
              <span>Fiche</span>
              <span>Situation</span>
              <span className="text-right">Actions</span>
            </div>

            <ul className="space-y-3 lg:space-y-0">
              {chauffeurs.loading && chauffeurs.items.length === 0
                ? Array.from({ length: 3 }, (_, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-4 rounded-[var(--radius-md)] border border-border p-4 lg:rounded-none lg:border-0 lg:border-b lg:border-border lg:px-6 lg:py-5"
                    >
                      <Skeleton className="size-11 shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-36" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </li>
                  ))
                : chauffeurs.items.map((c) => {
                    const nom = nomChauffeur(c);
                    const statut = STATUTS_CHAUFFEUR[c.statut];
                    const telephone = afficherTelephone(c.telephone);
                    return (
                      <li key={c.id}>
                        <div
                          onClick={() => router.push(ficheDe(c))}
                          className={`grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[var(--radius-md)] border border-border bg-surface p-4 transition-colors lg:items-center lg:gap-4 lg:rounded-none lg:border-0 lg:border-b lg:border-border lg:bg-transparent lg:px-6 lg:py-4 lg:hover:bg-background lg:[&:last-child]:border-b-0 ${GRILLE_PC} lg:grid`}
                        >
                          {/* Avatar, nom, code */}
                          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
                            <Link
                              href={ficheDe(c)}
                              onClick={(e) => e.stopPropagation()}
                              className="flex min-w-0 items-center gap-3"
                            >
                              <AvatarChauffeur
                                nom={nom}
                                photo={fichierUrl(c.photo_chemin)}
                                className="size-11"
                              />
                              <div className="min-w-0">
                                <p className="break-words font-semibold text-text-main lg:truncate lg:hover:text-primary">
                                  {nom}
                                </p>
                                <code className="block break-all text-xs text-text-muted lg:break-normal">
                                  {c.identifiant}
                                </code>
                              </div>
                            </Link>
                          </div>

                          {/* Menu actions : en haut à droite sur mobile, dernière colonne sur PC */}
                          <div className="col-start-2 row-start-1 lg:col-start-6 lg:row-start-1">
                            <RowActions
                              actions={[
                                {
                                  label: "Voir la fiche",
                                  icon: Eye,
                                  onClick: () => router.push(ficheDe(c)),
                                },
                                {
                                  label: "Modifier",
                                  icon: Pencil,
                                  visible: droits?.modifier === true,
                                  onClick: () => setFormulaire({ chauffeur: c }),
                                },
                                {
                                  label: "Retirer de mes chauffeurs",
                                  icon: UserMinus,
                                  variant: "danger",
                                  visible: droits?.supprimer === true,
                                  onClick: () => setRetrait(c),
                                },
                              ]}
                            />
                          </div>

                          {/* Badge de la fiche */}
                          <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-4 lg:row-start-1">
                            <StatusBadge tone={statut.tone} label={statut.label} />
                          </div>

                          {/* Type de chauffeur et type de véhicule */}
                          <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
                            {c.type_chauffeur_nom ? (
                              <div className="flex min-w-0 items-start gap-2">
                                <Briefcase className="mt-0.5 size-4 shrink-0 text-primary" />
                                <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 lg:flex-col lg:items-start lg:gap-0">
                                  <span className="break-words text-sm font-medium text-text-main">
                                    {c.type_chauffeur_nom}
                                  </span>
                                  {c.type_vehicule_nom && (
                                    <>
                                      <span aria-hidden="true" className="text-text-muted lg:hidden">
                                        ·
                                      </span>
                                      <span className="break-words text-xs text-text-muted">
                                        {c.type_vehicule_nom}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <span className="text-sm text-text-muted">—</span>
                            )}
                          </div>

                          {/* Téléphone + bouton appeler (mobile) */}
                          <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-3 lg:row-start-1">
                            <div className="flex min-w-0 items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2">
                                <Phone className="size-4 shrink-0 text-primary" />
                                <span className="break-words text-sm text-text-main">
                                  {telephone || "—"}
                                </span>
                              </div>
                              {c.telephone && (
                                <a
                                  href={`tel:${c.telephone.replace(/\s/g, "")}`}
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label={`Appeler ${nom}`}
                                  title={`Appeler ${nom}`}
                                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface text-primary transition-colors hover:border-primary lg:hidden"
                                >
                                  <PhoneCall className="size-4" />
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Situation : un seul contrôle */}
                          <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-5 lg:row-start-1">
                            <p className="mb-1.5 text-xs font-medium text-text-muted lg:hidden">
                              Situation
                            </p>
                            <SituationChauffeur
                              chauffeur={c}
                              modifiable={droits?.modifier === true}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
            </ul>
          </>
        )}
      </div>

      <p className="flex items-start gap-2 text-xs text-text-muted sm:text-sm">
        <Info className="mt-0.5 size-4 shrink-0" />
        Un chauffeur ajouté apparaît « En vérification » jusqu&apos;à ce que la mairie valide sa
        fiche. Vous gérez sa situation : actif, inactif ou suspendu.
      </p>

      {formulaire && (
        <ChauffeurFormModal
          key={formulaire.chauffeur?.id ?? "nouveau"}
          espace="proprietaire"
          chauffeur={formulaire.chauffeur}
          onClose={() => setFormulaire(null)}
        />
      )}

      <ConfirmDialog
        open={retrait !== null}
        title="Retirer le chauffeur"
        message={
          <>
            Retirer <strong>{retrait && nomChauffeur(retrait)}</strong> de vos chauffeurs ? Sa fiche
            reste enregistrée à la mairie.
          </>
        }
        onConfirm={onRetrait}
        onClose={() => setRetrait(null)}
      />
    </div>
  );
}

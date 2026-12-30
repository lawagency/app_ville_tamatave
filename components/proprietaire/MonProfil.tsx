"use client";

import { useState, type ReactNode } from "react";
import {
  Ban,
  Briefcase,
  CalendarDays,
  Camera,
  Circle,
  CircleCheck,
  CircleMinus,
  CircleX,
  ClipboardList,
  Clock,
  FileWarning,
  IdCard,
  Info,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import DatePicker from "@/components/DatePicker";
import { CinInput, TelephoneInput } from "@/components/FormatInput";
import FormModal, { FormSection } from "@/components/FormModal";
import PhotoInput from "@/components/PhotoInput";
import { Anneau } from "@/components/portail/ProfilElements";
import Skeleton from "@/components/Skeleton";
import { Avatar, Field, StatusBadge } from "@/components/ui";
import { fichierUrl, formatDate } from "@/lib/api";
import { afficherTelephone, formaterCin } from "@/lib/formats";
import { A_COMPLETER, completion } from "@/lib/maFiche";
import { useAction } from "@/lib/useAction";
import { STATUTS_FICHE, type StatutFiche } from "@/types";
import { useMaFicheStore } from "@/stores";

const CHAMPS_ENVOYES = [
  "cin",
  "date_naissance",
  "lieu_naissance",
  "sexe",
  "profession",
  "telephone_principal",
  "telephone_secondaire",
  "adresse",
];

/** Ce que chaque statut signifie pour le propriétaire. */
const EXPLICATIONS: Record<StatutFiche, { icon: LucideIcon; texte: string }> = {
  en_verification: {
    icon: Clock,
    texte: "La mairie vérifie vos informations et vos pièces. Vous serez informé du résultat.",
  },
  dossier_incomplet: {
    icon: FileWarning,
    texte:
      "Il manque des informations ou des pièces. Complétez votre profil ou passez à la mairie.",
  },
  actif: {
    icon: CircleCheck,
    texte: "Votre dossier a été vérifié et validé par la mairie.",
  },
  suspendu: {
    icon: Ban,
    texte: "Votre dossier est suspendu. Rapprochez-vous de la mairie pour en connaître la raison.",
  },
  inactif: {
    icon: CircleMinus,
    texte: "Votre dossier n'est plus actif. Contactez la mairie pour le réactiver.",
  },
  radie: {
    icon: CircleX,
    texte: "Votre dossier a été radié. Contactez la mairie pour plus d'informations.",
  },
};

const NOTE_MAIRIE =
  "Nom, prénom et email sont gérés par la mairie. Pour les corriger, présentez-vous avec votre CIN.";

type ChampProfilProps = {
  label: string;
  valeur?: ReactNode;
  icon: LucideIcon;
  /** Champ géré par la mairie : pas de lien « À compléter ». */
  verrouille?: boolean;
  /** Champ sur toute la largeur de la grille. */
  plein?: boolean;
  onCompleter: () => void;
};

/** Un champ en lecture seule : icône à gauche, libellé et valeur dans le même fond. */
function ChampProfil({
  label,
  valeur,
  icon: Icon,
  verrouille,
  plein,
  onCompleter,
}: ChampProfilProps) {
  const base =
    "flex w-full items-start gap-3 rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5";
  return (
    <div className={plein ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      {valeur ? (
        <div className={base}>
          <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] leading-tight text-text-muted">{label}</p>
            <p className="mt-0.5 break-words text-sm text-text-main">{valeur}</p>
          </div>
        </div>
      ) : verrouille ? (
        <div className={base}>
          <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] leading-tight text-text-muted">{label}</p>
            <p className="mt-0.5 break-words text-sm text-text-muted">Non renseigné</p>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={onCompleter}
          className={`${base} text-left transition-colors hover:border-primary`}
        >
          <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] leading-tight text-text-muted">{label}</span>
            <span className="mt-0.5 block break-words text-sm text-text-muted">À compléter</span>
          </span>
          <Plus className="size-4 shrink-0 text-text-muted" />
        </button>
      )}
    </div>
  );
}

/** Titre de sous-section avec petite icône sur fond doux, puis trait fin. */
function TitreSousSection({ titre, icon: Icon }: { titre: string; icon: LucideIcon }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-border pb-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
        <Icon className="size-4" />
      </span>
      <h3 className="card-title">{titre}</h3>
    </div>
  );
}

/** Fiche du propriétaire connecté : consultation et modification. */
export default function MonProfil() {
  const { fiche, error: erreur, modifier, envoyerPhoto } = useMaFicheStore();
  const [formOpen, setFormOpen] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const enregistrement = useAction();

  if (erreur) return <p className="alert-error">{erreur}</p>;
  if (!fiche) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-52 w-full" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  const { manquants, pct } = completion(fiche);
  const cleStatut = fiche.statut ?? "en_verification";
  const statut = { ...STATUTS_FICHE[cleStatut], icon: EXPLICATIONS[cleStatut].icon };
  const nom = `${fiche.prenom} ${fiche.nom.toUpperCase()}`;
  const libelleBouton = pct === 100 ? "Modifier mon profil" : "Compléter mon profil";

  // Informations manquantes d'abord, puis celles déjà renseignées, en discret
  const triees = [
    ...manquants,
    ...A_COMPLETER.filter((c) => !manquants.some((m) => m.champ === c.champ)),
  ];

  function ouvrir() {
    setPhoto(null);
    setFormOpen(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const saisie = new FormData(e.currentTarget);
    const body: Record<string, string> = {};
    for (const champ of CHAMPS_ENVOYES) {
      const v = String(saisie.get(champ) ?? "").trim();
      // Date et sexe sont validés par format : omis s'ils sont vides
      if (v || !["date_naissance", "sexe"].includes(champ)) body[champ] = v;
    }
    const ok = await enregistrement.run(async () => {
      await modifier(body);
      if (photo) await envoyerPhoto(photo);
    }, "Votre profil a été mis à jour");
    if (ok) setFormOpen(false);
  }

  const texteManquants = `${manquants.length} information${manquants.length > 1 ? "s" : ""} à ajouter`;

  return (
    <div className="space-y-6 pb-24 sm:pb-0">
      {/* Carte identité pleine largeur (transparente sur mobile) */}
      <section className="card mobile-flat">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-5 lg:flex-nowrap">
          {/* Avatar rond avec bouton caméra en bas à droite */}
          <div className="relative size-20 shrink-0 sm:size-24">
            <Avatar
              label={nom}
              photo={fichierUrl(fiche.photo_chemin)}
              className="size-full border-2 border-surface bg-primary/5 text-2xl shadow-sm sm:text-3xl"
            />
            <button
              type="button"
              onClick={ouvrir}
              aria-label="Changer ma photo"
              title="Changer ma photo"
              className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full border-2 border-surface bg-primary text-white transition-colors hover:bg-primary-hover"
            >
              <Camera className="size-4" />
            </button>
          </div>

          {/* Nom, email, badge de statut */}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h1 className="break-words text-2xl font-bold text-text-main">{nom}</h1>
            <p className="mt-0.5 break-all text-xs text-text-muted sm:text-sm">{fiche.email}</p>
            <div className="mt-2 flex justify-center sm:justify-start">
              <StatusBadge tone={statut.tone} label={statut.label} />
            </div>
          </div>

          {/* Identifiant et date d'inscription : valeur en haut, libellé en dessous */}
          <div className="flex items-center justify-center sm:border-l sm:border-border sm:pl-6">
            <div className="min-w-0 px-3 text-center sm:px-0 sm:text-left">
              <p className="break-all font-mono text-xs font-semibold text-text-main sm:text-sm">
                {fiche.identifiant}
              </p>
              <p className="mt-0.5 text-[11px] text-text-muted">Identifiant</p>
            </div>
            <div className="min-w-0 border-l border-border px-3 text-center sm:pl-6 sm:pr-0 sm:text-left">
              <p className="whitespace-nowrap text-xs font-semibold text-text-main sm:text-sm">
                {formatDate(fiche.created_at)}
              </p>
              <p className="mt-0.5 text-[11px] text-text-muted">Inscrit le</p>
            </div>
          </div>

          {/* Unique bouton principal de la page */}
          <button
            type="button"
            onClick={ouvrir}
            className="btn-primary inline-flex w-full shrink-0 items-center justify-center gap-2 py-3 sm:ml-auto sm:w-auto sm:py-2"
          >
            <Pencil className="size-4" />
            {libelleBouton}
          </button>
        </div>
      </section>

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* Colonne principale : informations personnelles */}
        <div className="order-2 min-w-0 lg:order-none">
          <section className="card mobile-flat min-w-0 p-0 sm:p-6">
            <div className="hidden items-center gap-3 sm:flex">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
                <UserRound className="size-4" />
              </span>
              <h2 className="text-base font-bold text-text-main">Informations personnelles</h2>
            </div>

            {/* Identité */}
            <div className="sm:mt-6">
              <TitreSousSection titre="Identité" icon={UserRound} />
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <ChampProfil
                  label="Nom"
                  valeur={fiche.nom.toUpperCase()}
                  icon={UserRound}
                  verrouille
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="Prénom"
                  valeur={fiche.prenom}
                  icon={UserRound}
                  verrouille
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="CIN"
                  valeur={formaterCin(fiche.cin)}
                  icon={IdCard}
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="Sexe"
                  valeur={fiche.sexe === "M" ? "Masculin" : fiche.sexe === "F" ? "Féminin" : null}
                  icon={Users}
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="Date de naissance"
                  valeur={fiche.date_naissance ? formatDate(fiche.date_naissance) : null}
                  icon={CalendarDays}
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="Lieu de naissance"
                  valeur={fiche.lieu_naissance}
                  icon={MapPin}
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="Profession"
                  valeur={fiche.profession}
                  icon={Briefcase}
                  plein
                  onCompleter={ouvrir}
                />
              </div>
            </div>

            {/* Coordonnées */}
            <div className="mt-6 border-t border-border pt-6">
              <TitreSousSection titre="Coordonnées" icon={Phone} />
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <ChampProfil
                  label="Téléphone principal"
                  valeur={afficherTelephone(fiche.telephone_principal)}
                  icon={Phone}
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="Téléphone secondaire"
                  valeur={afficherTelephone(fiche.telephone_secondaire)}
                  icon={Phone}
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="Email"
                  valeur={fiche.email}
                  icon={Mail}
                  verrouille
                  plein
                  onCompleter={ouvrir}
                />
                <ChampProfil
                  label="Adresse"
                  valeur={fiche.adresse}
                  icon={MapPin}
                  plein
                  onCompleter={ouvrir}
                />
              </div>
            </div>

            {/* Note mairie en bas de la carte */}
            <p className="mt-6 flex items-start gap-2 border-t border-border pt-4 text-xs text-text-muted">
              <Info className="mt-0.5 size-4 shrink-0" />
              <span className="min-w-0 break-words">{NOTE_MAIRIE}</span>
            </p>
          </section>
        </div>

        {/* Colonne de droite : cartes empilées verticalement */}
        <aside className="contents lg:order-none lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <section className="card mobile-flat order-1 min-w-0 p-0 sm:p-6 lg:order-none">
            <div className="flex items-center justify-between gap-4">
              <h2 className="card-title whitespace-nowrap">Profil complété</h2>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
                <ClipboardList className="size-5" />
              </span>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <Anneau pct={pct} />
              <p className="min-w-0 flex-1 break-words text-sm text-text-muted">
                {manquants.length === 0
                  ? "Toutes vos informations sont renseignées."
                  : texteManquants}
              </p>
            </div>
            <ul
              className={`${
                pct === 100 ? "hidden sm:block" : ""
              } mt-5 space-y-2.5 border-t border-border pt-5`}
            >
              {triees.map(({ champ, label }) => {
                const fait = !manquants.some((m) => m.champ === champ);
                if (fait) {
                  return (
                    <li key={String(champ)} className="flex items-center gap-2.5">
                      <CircleCheck className="size-4 shrink-0 text-text-muted" />
                      <span className="min-w-0 break-words text-sm text-text-muted">{label}</span>
                    </li>
                  );
                }
                return (
                  <li key={String(champ)}>
                    <button
                      type="button"
                      onClick={ouvrir}
                      className="flex w-full items-center gap-2.5 text-left text-sm font-medium text-text-main underline decoration-border decoration-1 underline-offset-2 transition-colors hover:text-primary"
                    >
                      <Circle className="size-4 shrink-0 text-primary" />
                      <span className="min-w-0 break-words">{label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card mobile-flat order-3 min-w-0 p-0 sm:p-6 lg:order-none">
            <div className="flex items-center justify-between gap-4">
              <h2 className="card-title whitespace-nowrap">Statut du dossier</h2>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
                <ShieldCheck className="size-5" />
              </span>
            </div>
            <div className="mt-4">
              <StatusBadge tone={statut.tone} label={statut.label} />
            </div>
            <p className="mt-3 break-words text-sm text-text-muted">
              {EXPLICATIONS[cleStatut].texte}
            </p>
          </section>
        </aside>
      </div>

      <FormModal
        open={formOpen}
        centrage="ecran"
        size="lg"
        title="Mon profil"
        subtitle="Nom, prénom et email sont gérés par la mairie."
        onClose={() => setFormOpen(false)}
        onSubmit={onSubmit}
        submitLabel="Enregistrer"
        pending={enregistrement.pending}
        formKey={fiche.id}
      >
        <PhotoInput actuelle={fichierUrl(fiche.photo_chemin)} fichier={photo} onChange={setPhoto} />

        <FormSection columns={3} title="Identité" icon={UserRound}>
          <Field label="CIN">
            <CinInput name="cin" defaultValue={fiche.cin} />
          </Field>
          <Field label="Date de naissance">
            <DatePicker name="date_naissance" defaultValue={fiche.date_naissance} />
          </Field>
          <Field label="Lieu de naissance">
            <input
              name="lieu_naissance"
              defaultValue={fiche.lieu_naissance ?? ""}
              className="input-field"
            />
          </Field>
          <Field label="Sexe">
            <select name="sexe" defaultValue={fiche.sexe ?? ""} className="input-field">
              <option value="">Non précisé</option>
              <option value="M">Masculin</option>
              <option value="F">Féminin</option>
            </select>
          </Field>
          <Field label="Profession">
            <input
              name="profession"
              defaultValue={fiche.profession ?? ""}
              className="input-field"
            />
          </Field>
        </FormSection>

        <FormSection columns={2} title="Contact" icon={IdCard}>
          <Field label="Téléphone *">
            <TelephoneInput
              name="telephone_principal"
              required
              defaultValue={fiche.telephone_principal}
            />
          </Field>
          <Field label="Téléphone secondaire">
            <TelephoneInput name="telephone_secondaire" defaultValue={fiche.telephone_secondaire} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Adresse">
              <input
                name="adresse"
                defaultValue={fiche.adresse ?? ""}
                placeholder="Lot, quartier, fokontany"
                className="input-field"
              />
            </Field>
          </div>
        </FormSection>

        <p className="flex items-start gap-2 text-xs text-text-muted">
          <IdCard className="mt-0.5 size-4 shrink-0" />
          Pour corriger votre nom, prénom ou email, adressez-vous à la mairie avec votre CIN.
        </p>
      </FormModal>
    </div>
  );
}

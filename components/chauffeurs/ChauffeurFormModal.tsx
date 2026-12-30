"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  CircleCheck,
  Contact,
  Hash,
  IdCard,
  KeyRound,
  NotebookPen,
  RefreshCw,
  UserRound,
} from "lucide-react";
import DatePicker from "@/components/DatePicker";
import FormModal, { FormSection } from "@/components/FormModal";
import { CinInput, TelephoneInput } from "@/components/FormatInput";
import PasswordInput from "@/components/PasswordInput";
import PhotoInput from "@/components/PhotoInput";
import SelectSearchable, { type OptionSelect } from "@/components/SelectSearchable";
import { Field } from "@/components/ui";
import { cinValide, telephoneValide } from "@/lib/formats";
import { api, fichierUrl } from "@/lib/api";
import { chauffeursRoutes, parametresIndentifiantsRoutes } from "@/lib/apiRoutes";
import { peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import type { Chauffeur, TypeChauffeurPropose } from "@/types";
import {
  useAuthStore,
  useChauffeursStore,
  useMesChauffeursStore,
  useProprietairesStore,
  useTypesChauffeursStore,
} from "@/stores";
import { nomChauffeur } from "./ChauffeurStatutModals";

const CHAMPS_TEXTE = ["nom", "prenom", "lieu_naissance", "telephone", "adresse", "cin", "notes"];

/** Corps envoyé à l'API : les champs vidés sont envoyés vides pour être effacés. */
function corpsDuFormulaire(form: HTMLFormElement, creerCompte: boolean) {
  const saisie = new FormData(form);
  const texte = (champ: string) => String(saisie.get(champ) ?? "").trim();
  const body: Record<string, string | number | boolean | null> = {
    type_chauffeur_id: Number(texte("type_chauffeur_id")),
  };
  for (const champ of CHAMPS_TEXTE) body[champ] = texte(champ);
  // Champs validés par format côté API : omis s'ils sont vides
  for (const champ of ["email", "date_naissance"]) {
    if (texte(champ)) body[champ] = texte(champ);
  }
  // Liste présente seulement côté mairie ; vide : plus rattaché à un propriétaire
  if (saisie.has("proprietaire_id")) {
    body.proprietaire_id = texte("proprietaire_id") ? Number(texte("proprietaire_id")) : null;
  }
  if (creerCompte) {
    body.creer_compte = true;
    body.mot_de_passe = String(saisie.get("mot_de_passe") ?? "");
  }
  return body;
}

/** Mot de passe initial de 10 caractères, à transmettre au chauffeur. */
function genererMotDePasse() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const octets = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(octets, (o) => alphabet[o % alphabet.length]).join("");
}

type TypePropose = TypeChauffeurPropose & { actif?: boolean };

/** Types proposés, regroupés par type de véhicule ; un type désactivé reste visible s'il est déjà choisi. */
function groupesDeTypes(types: TypePropose[], actuelId?: number | null) {
  const groupes = new Map<string, TypePropose[]>();
  for (const t of types) {
    if (t.actif === false && Number(t.id) !== Number(actuelId)) continue;
    groupes.set(t.type_vehicule_nom, [...(groupes.get(t.type_vehicule_nom) ?? []), t]);
  }
  return [...groupes.entries()];
}

type Props = {
  /** `null` : création d'un nouveau chauffeur. */
  chauffeur: Chauffeur | null;
  /**
   * `mairie` (par défaut) : tous les champs, compte d'accès et propriétaire.
   * `proprietaire` : le propriétaire connecté ajoute ou modifie un de ses chauffeurs.
   */
  espace?: "mairie" | "proprietaire";
  /** Ouvre la modification avec la création du compte déjà cochée. */
  avecCompte?: boolean;
  onClose: () => void;
  /** Appelé après l'enregistrement (fiche et photo). */
  onSaved?: (fiche: Chauffeur) => void;
};

/**
 * Formulaire de création / modification d'un chauffeur.
 * À monter seulement quand il est ouvert : son état part des props.
 */
export default function ChauffeurFormModal({
  chauffeur: editing,
  espace = "mairie",
  avecCompte = false,
  onClose,
  onSaved,
}: Props) {
  const mairie = espace === "mairie";
  const store = mairie ? useChauffeursStore : useMesChauffeursStore;
  const chemin = mairie ? chauffeursRoutes.list : chauffeursRoutes.mesChauffeurs;
  const user = useAuthStore((s) => s.user);
  const voitProprietaires = mairie && peutVoir(user, "proprietaires");
  const typesMairie = useTypesChauffeursStore((s) => s.items);
  const [typesProprietaire, setTypesProprietaire] = useState<TypePropose[]>([]);
  const proprietaires = useProprietairesStore((s) => s.items);
  const [creerCompte, setCreerCompte] = useState(avecCompte);
  const [motDePasse, setMotDePasse] = useState(genererMotDePasse);
  const [photo, setPhoto] = useState<File | null>(null);
  const [prochain, setProchain] = useState<string | null>(null);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const enregistrement = useAction();

  const effacerErreur = (champ: string) =>
    setErreurs((actuelles) => {
      if (!actuelles[champ]) return actuelles;
      const suivantes = { ...actuelles };
      delete suivantes[champ];
      return suivantes;
    });

  useEffect(() => {
    if (!mairie) {
      // Le propriétaire n'a pas accès au paramétrage : route dédiée aux types actifs
      api<TypePropose[]>(chauffeursRoutes.mesChauffeursTypes)
        .then(setTypesProprietaire)
        .catch(() => setTypesProprietaire([]));
      return;
    }
    useTypesChauffeursStore.getState().fetchAll();
    if (voitProprietaires) useProprietairesStore.getState().fetchAll();
  }, [mairie, voitProprietaires]);

  // Aperçu seulement : l'API attribue l'identifiant à l'enregistrement
  // (route ouverte à tout compte connecté, propriétaire compris)
  useEffect(() => {
    if (editing) return;
    api<{ identifiant: string }>(parametresIndentifiantsRoutes.prochain("chauffeur"))
      .then((r) => setProchain(r.identifiant))
      .catch(() => setProchain(null));
  }, [editing]);

  const types: TypePropose[] = mairie ? typesMairie : typesProprietaire;
  const groupes = groupesDeTypes(types, editing?.type_chauffeur_id);
  const optionsTypes: OptionSelect[] = groupes.flatMap(([vehicule, liste]) =>
    liste.map((t) => ({ value: String(t.id), label: t.nom, groupe: vehicule })),
  );
  const optionsProprietaires: OptionSelect[] = proprietaires.map((p) => ({
    value: String(p.id),
    label: `${p.prenom} ${p.nom.toUpperCase()} · ${p.identifiant}`,
  }));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulaire = e.currentTarget;
    const saisie = new FormData(formulaire);
    const compteACreer = mairie && creerCompte && !editing?.user_id;

    // Validation sous chaque champ concerné
    const nouvelles: Record<string, string> = {};
    if (!String(saisie.get("nom") ?? "").trim()) nouvelles.nom = "Le nom est obligatoire.";
    if (!String(saisie.get("prenom") ?? "").trim())
      nouvelles.prenom = "Le prénom est obligatoire.";
    if (!String(saisie.get("type_chauffeur_id") ?? "").trim()) {
      nouvelles.type_chauffeur_id = types.length
        ? "Choisissez un type de chauffeur."
        : "Aucun type de chauffeur disponible.";
    }
    const telephone = String(saisie.get("telephone") ?? "");
    if (!telephone) nouvelles.telephone = "Le téléphone est obligatoire.";
    else if (!telephoneValide(telephone)) {
      nouvelles.telephone = "Numéro incomplet : 034 12 345 67 ou +261 34 12 345 67.";
    }
    const cin = String(saisie.get("cin") ?? "");
    if (cin && !cinValide(cin)) nouvelles.cin = "La CIN compte 12 chiffres.";
    const email = String(saisie.get("email") ?? "").trim();
    if (compteACreer && !email) nouvelles.email = "L'email est obligatoire.";
    else if (email && !/^\S+@\S+\.\S+$/.test(email)) nouvelles.email = "Adresse email invalide.";
    if (compteACreer) {
      const motDePasseSaisi = String(saisie.get("mot_de_passe") ?? "");
      if (motDePasseSaisi.length < 6)
        nouvelles.mot_de_passe = "Le mot de passe compte au moins 6 caractères.";
    }
    setErreurs(nouvelles);
    if (Object.keys(nouvelles).length > 0) {
      formulaire.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }

    const body = corpsDuFormulaire(formulaire, compteACreer);
    const { create, update, fetchAll } = store.getState();
    let enregistree: Chauffeur | null = null;
    const ok = await enregistrement.run(
      async () => {
        enregistree = editing ? await update(editing.id, body) : await create(body);
        // La photo part après la fiche : sa route a besoin de l'id et de l'identifiant
        if (photo) {
          const envoi = new FormData();
          envoi.append("photo", photo);
          enregistree = await api<Chauffeur>(`${chemin}/${enregistree.id}/photo`, "POST", envoi);
          await fetchAll({ force: true });
        }
      },
      compteACreer
        ? `Chauffeur enregistré, compte actif pour ${body.email}`
        : editing
          ? "Chauffeur modifié"
          : "Chauffeur enregistré",
    );
    if (ok && enregistree) {
      onSaved?.(enregistree);
      onClose();
    }
  }

  return (
    <FormModal
      size="lg"
      open
      title={editing ? "Modifier le chauffeur" : "Nouveau chauffeur"}
      subtitle={
        editing
          ? nomChauffeur(editing)
          : mairie
            ? "Les champs marqués * sont obligatoires."
            : "La mairie vérifiera la fiche avant de la valider."
      }
      onClose={onClose}
      onSubmit={onSubmit}
      submitLabel={editing ? "Enregistrer" : "Créer"}
      pending={enregistrement.pending}
      formKey={editing?.id ?? "nouveau"}
      noValidate
    >
      <PhotoInput
        actuelle={fichierUrl(editing?.photo_chemin)}
        fichier={photo}
        onChange={setPhoto}
        centre
      />

      <FormSection columns={2} title="Identité" icon={UserRound}>
        <div>
          <Field label="Nom *">
            <input
              name="nom"
              required
              aria-invalid={!!erreurs.nom}
              aria-describedby={erreurs.nom ? "erreur-nom" : undefined}
              onChange={() => effacerErreur("nom")}
              defaultValue={editing?.nom}
              className={`input-field ${erreurs.nom ? "border-danger" : ""}`}
            />
          </Field>
          {erreurs.nom && (
            <p id="erreur-nom" className="mt-1 break-words text-xs text-danger">
              {erreurs.nom}
            </p>
          )}
        </div>
        <div>
          <Field label="Prénom *">
            <input
              name="prenom"
              required
              aria-invalid={!!erreurs.prenom}
              aria-describedby={erreurs.prenom ? "erreur-prenom" : undefined}
              onChange={() => effacerErreur("prenom")}
              defaultValue={editing?.prenom}
              className={`input-field ${erreurs.prenom ? "border-danger" : ""}`}
            />
          </Field>
          {erreurs.prenom && (
            <p id="erreur-prenom" className="mt-1 break-words text-xs text-danger">
              {erreurs.prenom}
            </p>
          )}
        </div>
        <div>
          <Field label="Type de chauffeur *">
            {/* La clé remonte la liste quand les types arrivent, pour garder la valeur choisie */}
            <SelectSearchable
              key={types.length}
              name="type_chauffeur_id"
              options={optionsTypes}
              defaultValue={editing?.type_chauffeur_id ?? ""}
              placeholder={types.length ? "Choisir…" : "Aucun type de chauffeur"}
              ariaLabel="Type de chauffeur"
              onChange={() => effacerErreur("type_chauffeur_id")}
            />
          </Field>
          {erreurs.type_chauffeur_id && (
            <p className="mt-1 break-words text-xs text-danger">{erreurs.type_chauffeur_id}</p>
          )}
        </div>
        <Field label="Date de naissance">
          <DatePicker name="date_naissance" defaultValue={editing?.date_naissance} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Lieu de naissance">
            <input
              name="lieu_naissance"
              defaultValue={editing?.lieu_naissance ?? ""}
              className="input-field"
            />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Pièces d'identité" icon={IdCard}>
        <Field label="Identifiant">
          <div className="input-field flex items-center gap-2 bg-background">
            <Hash className="size-4 shrink-0 text-text-muted" />
            {editing ? (
              <code className="font-mono font-semibold text-primary">{editing.identifiant}</code>
            ) : prochain ? (
              <>
                <code className="font-mono font-semibold text-primary">{prochain}</code>
                <span className="text-xs text-text-muted">attribué automatiquement</span>
              </>
            ) : (
              <span className="text-sm text-text-muted">Attribué automatiquement</span>
            )}
          </div>
        </Field>
        <div>
          <Field label="CIN">
            <CinInput name="cin" defaultValue={editing?.cin} />
          </Field>
          {erreurs.cin && (
            <p className="mt-1 break-words text-xs text-danger">{erreurs.cin}</p>
          )}
        </div>
      </FormSection>

      <FormSection title="Contact" icon={Contact}>
        <div>
          <Field label="Téléphone *">
            <TelephoneInput name="telephone" required defaultValue={editing?.telephone} />
          </Field>
          {erreurs.telephone && (
            <p className="mt-1 break-words text-xs text-danger">{erreurs.telephone}</p>
          )}
        </div>
        <div>
          <Field label={mairie && creerCompte && !editing?.user_id ? "Email *" : "Email"}>
            <input
              name="email"
              type="email"
              required={mairie && creerCompte && !editing?.user_id}
              aria-invalid={!!erreurs.email}
              onChange={() => effacerErreur("email")}
              defaultValue={editing?.email ?? ""}
              className={`input-field ${erreurs.email ? "border-danger" : ""}`}
            />
          </Field>
          {erreurs.email && (
            <p className="mt-1 break-words text-xs text-danger">{erreurs.email}</p>
          )}
        </div>
        <div className="sm:col-span-2">
          <Field label="Adresse">
            <input
              name="adresse"
              defaultValue={editing?.adresse ?? ""}
              placeholder="Lot, quartier, fokontany"
              className="input-field"
            />
          </Field>
        </div>
      </FormSection>

      {voitProprietaires && (
        <FormSection title="Propriétaire" icon={Briefcase} columns={1}>
          <Field label="Employé par">
            {/* La clé remonte la liste quand les propriétaires arrivent */}
            <SelectSearchable
              key={proprietaires.length}
              name="proprietaire_id"
              options={[ { value: "", label: "Aucun propriétaire" }, ...optionsProprietaires ]}
              defaultValue={editing?.proprietaire_id ?? ""}
              placeholder="Aucun propriétaire"
              ariaLabel="Employé par"
            />
          </Field>
        </FormSection>
      )}

      {mairie && (
        <FormSection title="Espace chauffeur" icon={KeyRound} columns={1}>
          {editing?.user_id ? (
            <p className="alert-info flex items-center gap-2">
              <CircleCheck className="size-4 shrink-0" />
              Compte déjà créé : le chauffeur se connecte avec{" "}
              <strong>{editing.compte_email ?? editing.email}</strong>.
            </p>
          ) : (
            <>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={creerCompte}
                  onChange={(e) => setCreerCompte(e.target.checked)}
                  className="size-4 accent-primary"
                />
                <span className="font-medium">
                  Créer son compte d&apos;accès (actif tout de suite)
                </span>
              </label>
              {creerCompte && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                  <Field label="Mot de passe initial *">
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <PasswordInput
                          name="mot_de_passe"
                          value={motDePasse}
                          onChange={(e) => setMotDePasse(e.target.value)}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          className="input-field font-mono"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setMotDePasse(genererMotDePasse())}
                        title="Générer un autre mot de passe"
                        aria-label="Générer un autre mot de passe"
                        className="btn-ghost px-3"
                      >
                        <RefreshCw className="size-4" />
                      </button>
                    </div>
                  </Field>
                  {erreurs.mot_de_passe && (
                    <p className="mt-1 break-words text-xs text-danger">{erreurs.mot_de_passe}</p>
                  )}
                  </div>
                  <p className="self-end pb-2 text-xs text-text-muted">
                    À transmettre au chauffeur : il ne sera plus affiché.
                  </p>
                </div>
              )}
            </>
          )}
        </FormSection>
      )}

      <FormSection title="Notes" icon={NotebookPen} columns={1}>
        <textarea
          name="notes"
          rows={3}
          defaultValue={editing?.notes ?? ""}
          placeholder="Informations utiles pour la mairie"
          aria-label="Notes"
          className="input-field"
        />
      </FormSection>
    </FormModal>
  );
}

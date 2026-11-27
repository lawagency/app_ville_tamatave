"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, ShieldCheck, SlidersHorizontal, Trash2 } from "lucide-react";
import FormModal, { FormSection } from "@/components/FormModal";
import { Field } from "@/components/ui";
import { toast } from "@/stores";
import {
  CIBLES_DOCUMENT,
  STATUTS_RESULTAT_AUTORISATION,
  type CibleDocument,
  type ConditionDocumentExpire,
  type ConditionsAutorisation,
  type ParametreAutorisationCirculation,
  type StatutResultatAutorisation,
  type TypeDocument,
} from "@/types";

export type RegleAutorisationPayload = {
  nom: string;
  description: string | null;
  priorite: number;
  statut_resultat: StatutResultatAutorisation;
  actif: boolean;
  conditions: ConditionsAutorisation;
};

type ConditionLigne = {
  cle: number;
  type_document: string;
  cible: CibleDocument | "";
};

let prochaineCleCondition = 0;
const nouvelleLigne = (type_document = "", cible: CibleDocument | "" = ""): ConditionLigne => ({
  cle: prochaineCleCondition++,
  type_document,
  cible,
});

export function peutModifierCondition(regle: ParametreAutorisationCirculation | null) {
  if (!regle) return true;
  const cles = Object.keys(regle.conditions ?? {});
  if (cles.length === 0) return true;
  if (cles.length !== 1 || cles[0] !== "documents_expires") return false;
  return Array.isArray(regle.conditions.documents_expires);
}

type Props = {
  open: boolean;
  regle: ParametreAutorisationCirculation | null;
  typesDocuments: TypeDocument[];
  prochainePriorite: number;
  pending: boolean;
  onClose: () => void;
  onSave: (payload: RegleAutorisationPayload) => Promise<void> | void;
};

type BodyProps = Omit<Props, "open" | "onClose" | "pending"> & {
  submitRef: React.RefObject<(() => void) | null>;
};

function RegleFormBody({
  regle,
  typesDocuments,
  prochainePriorite,
  onSave,
  submitRef,
}: BodyProps) {
  const conditionEditable = peutModifierCondition(regle);
  const typesActifs = typesDocuments.filter((type) => type.actif && type.duree_valeur);

  const [nom, setNom] = useState(regle?.nom ?? "");
  const [priorite, setPriorite] = useState(String(regle?.priorite ?? prochainePriorite));
  const [statutResultat, setStatutResultat] = useState<StatutResultatAutorisation>(
    regle?.statut_resultat ?? "non_autorise",
  );
  const [description, setDescription] = useState(regle?.description ?? "");
  const [actif, setActif] = useState(regle?.actif ?? true);
  const [lignes, setLignes] = useState<ConditionLigne[]>(() => {
    const existantes = regle?.conditions?.documents_expires ?? [];
    if (existantes.length > 0) {
      return existantes.map((c) => nouvelleLigne(c.type_document, c.cible));
    }
    return [nouvelleLigne()];
  });

  function ciblesPourDocument(nomDocument: string): CibleDocument[] {
    if (!nomDocument) return [];
    const type = typesDocuments.find((t) => t.nom === nomDocument);
    if (type && type.cibles.length > 0) return type.cibles;
    return Object.keys(CIBLES_DOCUMENT) as CibleDocument[];
  }

  function changerDocument(cle: number, nomDocument: string) {
    const cibles = ciblesPourDocument(nomDocument);
    setLignes((courantes) =>
      courantes.map((l) => {
        if (l.cle !== cle) return l;
        const cibleGarde = l.cible && cibles.includes(l.cible) ? l.cible : (cibles[0] ?? "");
        return { ...l, type_document: nomDocument, cible: cibleGarde };
      }),
    );
  }

  function changerCible(cle: number, cible: CibleDocument) {
    setLignes((courantes) => courantes.map((l) => (l.cle === cle ? { ...l, cible } : l)));
  }

  function retirerLigne(cle: number) {
    setLignes((courantes) => courantes.filter((l) => l.cle !== cle));
  }

  const soumettre = useCallback(() => {
    const nomPropre = nom.trim();
    const prioriteNombre = Number(priorite);
    if (!nomPropre) {
      toast.error("Saisissez un nom pour la règle.");
      return;
    }
    if (!Number.isInteger(prioriteNombre) || prioriteNombre < 1) {
      toast.error("La priorité doit être un entier supérieur ou égal à 1.");
      return;
    }

    let conditions: ConditionsAutorisation = regle?.conditions ?? {};
    if (conditionEditable) {
      if (lignes.length === 0 || lignes.some((l) => !l.type_document || !l.cible)) {
        toast.error("Choisissez un document et une fiche concernée pour chaque condition.");
        return;
      }
      const clesUniques = new Set(lignes.map((l) => `${l.type_document}::${l.cible}`));
      if (clesUniques.size !== lignes.length) {
        toast.error("Deux conditions identiques sont sélectionnées.");
        return;
      }
      conditions = {
        documents_expires: lignes.map(
          (l): ConditionDocumentExpire => ({
            type_document: l.type_document,
            cible: l.cible as CibleDocument,
          }),
        ),
      };
    }

    void onSave({
      nom: nomPropre,
      description: description.trim() || null,
      priorite: prioriteNombre,
      statut_resultat: statutResultat,
      actif,
      conditions,
    });
  }, [nom, priorite, regle, conditionEditable, lignes, onSave, description, statutResultat, actif]);

  useEffect(() => {
    submitRef.current = soumettre;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, soumettre]);

  const conditionsCompletes = lignes.filter((l) => l.type_document && l.cible);

  return (
    <>
      <FormSection title="Règle" icon={ShieldCheck}>
        <Field label="Nom *">
          <input
            name="nom"
            className="input-field"
            required
            maxLength={200}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder="Assurance expirée"
          />
        </Field>
        <Field label="Priorité *">
          <input
            name="priorite"
            type="number"
            className="input-field"
            required
            min={1}
            step={1}
            value={priorite}
            onChange={(e) => setPriorite(e.target.value)}
          />
          <span className="mt-1 block text-xs text-text-muted">
            1 = priorité la plus haute (évaluée en premier).
          </span>
        </Field>
        <Field label="Résultat *">
          <select
            name="statut_resultat"
            className="input-field"
            required
            value={statutResultat}
            onChange={(e) => setStatutResultat(e.target.value as StatutResultatAutorisation)}
          >
            {(
              Object.entries(STATUTS_RESULTAT_AUTORISATION) as [
                StatutResultatAutorisation,
                { label: string },
              ][]
            ).map(([value, info]) => (
              <option key={value} value={value}>
                {info.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm font-medium text-text-main">
            <input
              type="checkbox"
              name="actif"
              checked={actif}
              onChange={(e) => setActif(e.target.checked)}
              className="size-4 accent-primary"
            />
            Règle active
          </label>
        </div>
        <div className="sm:col-span-2">
          <Field label="Description (facultatif)">
            <textarea
              name="description"
              className="input-field min-h-20"
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Précisez quand cette règle doit s'appliquer."
            />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Condition de déclenchement" icon={SlidersHorizontal} columns={1}>
        {conditionEditable ? (
          <div className="space-y-3">
            {lignes.map((ligne, index) => {
              const optionsTypes = typesActifs.some((t) => t.nom === ligne.type_document)
                ? typesActifs
                : [
                    ...typesActifs,
                    ...(ligne.type_document
                      ? [
                          {
                            id: -index - 1,
                            nom: ligne.type_document,
                            duree_valeur: null,
                            duree_unite: null,
                            cibles: ciblesPourDocument(ligne.type_document),
                            actif: false,
                            created_at: "",
                          },
                        ]
                      : []),
                  ];
              const ciblesDisponibles = ciblesPourDocument(ligne.type_document);

              return (
                <div
                  key={ligne.cle}
                  className="grid items-end gap-3 rounded-md border border-border bg-background p-4 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <Field label="Document expiré *">
                    <select
                      className="input-field bg-surface"
                      required
                      value={ligne.type_document}
                      onChange={(e) => changerDocument(ligne.cle, e.target.value)}
                    >
                      <option value="" disabled>
                        Choisir un document
                      </option>
                      {optionsTypes.map((type) => (
                        <option key={type.nom} value={type.nom}>
                          {type.nom}
                          {!type.actif ? " (inactif)" : ""}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Fiche concernée *">
                    <select
                      className="input-field bg-surface"
                      required
                      disabled={!ligne.type_document}
                      value={ligne.cible}
                      onChange={(e) => changerCible(ligne.cle, e.target.value as CibleDocument)}
                    >
                      <option value="" disabled>
                        {ligne.type_document ? "Choisir une fiche" : "Choisir d'abord un document"}
                      </option>
                      {ciblesDisponibles.map((cible) => (
                        <option key={cible} value={cible}>
                          {CIBLES_DOCUMENT[cible]}
                        </option>
                      ))}
                    </select>
                  </Field>

                  {lignes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => retirerLigne(ligne.cle)}
                      aria-label="Retirer cette condition"
                      title="Retirer cette condition"
                      className="icon-btn mb-1 hover:text-danger"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setLignes((courantes) => [...courantes, nouvelleLigne()])}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                <Plus className="size-4" />
                Ajouter une condition
              </button>
              <p className="text-xs text-text-muted">
                La règle s&apos;applique si le document sélectionné est expiré à la date du jour.
              </p>
            </div>

            {conditionsCompletes.length > 0 && (
              <p className="alert-info">
                <strong>Aperçu :</strong> Si{" "}
                {conditionsCompletes
                  .map(
                    (c) =>
                      `${c.type_document} (${CIBLES_DOCUMENT[c.cible as CibleDocument]}) expiré`,
                  )
                  .join(" ou ")}{" "}
                → <strong>{STATUTS_RESULTAT_AUTORISATION[statutResultat].label}</strong> (Priorité{" "}
                {priorite || "—"})
              </p>
            )}

            {typesActifs.length === 0 && (
              <p className="alert-info">
                Aucun type de document actif avec une durée de validité n&apos;est disponible.
                Configurez-en un dans Configuration avant de créer cette règle.
              </p>
            )}
          </div>
        ) : (
          <p className="alert-info">
            Cette règle contient une condition avancée. Elle sera conservée sans modification
            pendant la mise à jour des autres champs.
          </p>
        )}
      </FormSection>
    </>
  );
}

export default function RegleAutorisationModal({
  open,
  regle,
  typesDocuments,
  prochainePriorite,
  pending,
  onClose,
  onSave,
}: Props) {
  const submitRef = useRef<(() => void) | null>(null);

  return (
    <FormModal
      open={open}
      title={regle ? "Modifier la règle" : "Créer une règle"}
      subtitle="Définissez la condition d'expiration, le résultat et l'ordre de priorité."
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        submitRef.current?.();
      }}
      submitLabel={regle ? "Enregistrer" : "Créer la règle"}
      pending={pending}
      formKey={regle?.id ?? "nouvelle-regle"}
    >
      <RegleFormBody
        regle={regle}
        typesDocuments={typesDocuments}
        prochainePriorite={prochainePriorite}
        onSave={onSave}
        submitRef={submitRef}
      />
    </FormModal>
  );
}

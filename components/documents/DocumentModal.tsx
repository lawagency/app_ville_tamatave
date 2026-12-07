"use client";

import { useEffect, useRef, useState } from "react";
import { UserRound, Car, Users } from "lucide-react";
import DatePicker from "@/components/DatePicker";
import FormModal from "@/components/FormModal";
import DragDropUpload, { type UploadedFile } from "@/components/documents/DragDropUpload";
import { api } from "@/lib/api";
import { documentsRoutes, typesDocumentsRoutes, typesDocumentsSousTypesRoutes } from "@/lib/apiRoutes";
import {
  libelleStatutDocument,
  statutDocumentAffiche,
  statutDocumentPourApi,
} from "@/lib/documentStatus";
import { useAction } from "@/lib/useAction";
import type { Document, SousTypeDocument, TypeDocument } from "@/types";
import {
  useProprietairesStore,
  useChauffeursStore,
  useVehiculesStore,
} from "@/stores";

type DocumentTargetType = "chauffeur" | "vehicule" | "proprietaire";
type ModalTypeDocument = Omit<TypeDocument, "cibles"> & { cibles: string[] };
type ApiList<T> = T[] | { data?: T[] };

function listFromResponse<T>(response: ApiList<T>): T[] {
  return Array.isArray(response) ? response as T[] : response.data ?? [];
}

function dateAvecDuree(
  dateEmission: string,
  typeDocument?: Pick<TypeDocument, "duree_valeur" | "duree_unite">,
): string {
  const { duree_valeur: duree, duree_unite: unite } = typeDocument ?? {};
  const correspondance = dateEmission.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!correspondance || !duree || !unite) return "";

  const [, anneeTexte, moisTexte, jourTexte] = correspondance;
  const annee = Number(anneeTexte);
  const mois = Number(moisTexte) - 1;
  const jour = Number(jourTexte);
  const date = new Date(annee, mois, jour);

  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois ||
    date.getDate() !== jour
  ) {
    return "";
  }

  if (unite === "jour") {
    date.setDate(date.getDate() + duree);
  } else {
    const moisCible = mois + (unite === "mois" ? duree : duree * 12);
    const dernierJourDuMois = new Date(annee, moisCible + 1, 0).getDate();
    date.setDate(Math.min(jour, dernierJourDuMois));
    date.setFullYear(annee, moisCible);
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

interface DocumentModalProps {
  document: Document | null;
  targetType?: DocumentTargetType;
  initialTargetId?: number;
  initialTypeId?: number;
  initialNumero?: string;
  initialTargetLabel?: string;
  lockTarget?: boolean;
  soumissionProprietaire?: boolean;
  replacementSource?: Document;
  onClose: () => void;
  onSaved?: (d: Document) => void | Promise<void>;
}

/** Formulaire de création / édition d'un document administratif. */
export default function DocumentModal({
  document: editing,
  targetType: initialTargetType,
  initialTargetId,
  initialTypeId,
  initialNumero,
  initialTargetLabel,
  lockTarget = false,
  soumissionProprietaire = false,
  replacementSource,
  onClose,
  onSaved,
}: DocumentModalProps) {
  const targetType = initialTargetType ?? (
    editing?.chauffeur_id
      ? "chauffeur"
      : editing?.vehicule_id
        ? "vehicule"
        : editing?.proprietaire_id
          ? "proprietaire"
          : editing?.type_document_cibles?.[0]
  );
  const [typeId, setTypeId] = useState(String(initialTypeId ?? editing?.type_document_id ?? replacementSource?.type_document_id ?? ""));
  const [sousTypeId, setSousTypeId] = useState(String(editing?.sous_type_id ?? replacementSource?.sous_type_id ?? ""));
  const [numero, setNumero] = useState(initialNumero ?? editing?.numero ?? replacementSource?.numero ?? "");
  const [dateEmission, setDateEmission] = useState(
    editing?.date_emission?.slice(0, 10) ?? replacementSource?.date_emission?.slice(0, 10) ?? "",
  );
  const [dateValidite, setDateValidite] = useState(
    editing?.date_validite?.slice(0, 10) ?? replacementSource?.date_validite?.slice(0, 10) ?? "",
  );
  const [statutManuel, setStatutManuel] = useState(() => {
    const statut = editing?.statut ?? "";
    return ["en_attente", "remplace", "archive", "rejete"].includes(statut) ? statut : "";
  });
  const [validiteAuto, setValiditeAuto] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [targetId, setTargetId] = useState<string>(
    initialTargetId ? String(initialTargetId) :
    editing?.chauffeur_id ? String(editing.chauffeur_id) :
    editing?.vehicule_id ? String(editing.vehicule_id) :
    editing?.proprietaire_id ? String(editing.proprietaire_id) :
    replacementSource?.chauffeur_id ? String(replacementSource.chauffeur_id) :
    replacementSource?.vehicule_id ? String(replacementSource.vehicule_id) :
    replacementSource?.proprietaire_id ? String(replacementSource.proprietaire_id) : ""
  );

  const [docTypes, setDocTypes] = useState<ModalTypeDocument[]>([]);
  const [sousTypes, setSousTypes] = useState<SousTypeDocument[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [loadingSousTypes, setLoadingSousTypes] = useState(false);
  const [loadingEntities, setLoadingEntities] = useState(!lockTarget);
  const [entityError, setEntityError] = useState<string>();
  const previousTargetType = useRef(targetType);

  const proprietaires = useProprietairesStore((s) => s.items);
  const chauffeurs = useChauffeursStore((s) => s.items);
  const vehicules = useVehiculesStore((s) => s.items);
  const enregistrement = useAction();

  useEffect(() => {
    if (!targetType) return;
    if (lockTarget) return;

    let cancelled = false;

    const fetchEntities = async () => {
      await Promise.resolve();
      if (cancelled) return;

      if (previousTargetType.current !== targetType) {
        setTargetId("");
        setTypeId("");
        setSousTypeId("");
        setSousTypes([]);
        previousTargetType.current = targetType;
      }

      setLoadingEntities(true);
      setEntityError(undefined);

      if (targetType === "chauffeur") {
        await useChauffeursStore.getState().fetchAll({ force: true });
        if (!cancelled) setEntityError(useChauffeursStore.getState().error);
      } else if (targetType === "proprietaire") {
        await useProprietairesStore.getState().fetchAll({ force: true });
        if (!cancelled) setEntityError(useProprietairesStore.getState().error);
      } else {
        await useVehiculesStore.getState().fetchAll({ force: true });
        if (!cancelled) setEntityError(useVehiculesStore.getState().error);
      }

      if (!cancelled) setLoadingEntities(false);
    };

    void fetchEntities();
    return () => {
      cancelled = true;
    };
  }, [targetType, lockTarget]);

  // Chargement des types de documents
  useEffect(() => {
    api<ApiList<ModalTypeDocument>>(
      soumissionProprietaire ? documentsRoutes.mesDocumentsTypes : typesDocumentsRoutes.list,
    )
      .then((data) => setDocTypes(listFromResponse(data)))
      .catch(() => setDocTypes([]))
      .finally(() => setLoadingTypes(false));
  }, [soumissionProprietaire]);

  // Chargement des sous-types quand le type change
  useEffect(() => {
    if (!typeId) return;

    let cancelled = false;
    const fetchSousTypes = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoadingSousTypes(true);

      try {
        const response = await api<ApiList<SousTypeDocument>>(
          soumissionProprietaire
            ? `${documentsRoutes.mesDocumentsSousTypes}?type_document_id=${typeId}`
            : `${typesDocumentsSousTypesRoutes.list}?type_document_id=${typeId}`,
        );
        if (!cancelled) setSousTypes(listFromResponse(response));
      } catch {
        if (!cancelled) setSousTypes([]);
      } finally {
        if (!cancelled) setLoadingSousTypes(false);
      }
    };

    void fetchSousTypes();
    return () => {
      cancelled = true;
    };
  }, [typeId, soumissionProprietaire]);

  // Liste des objets (chauffeurs, véhicules ou propriétaires)
  const currentItems = targetType === "chauffeur" ? chauffeurs
    : targetType === "vehicule" ? vehicules
    : proprietaires;

  function numeroAutomatique(entityId: string, documentTypeId: string) {
    if (lockTarget) return initialNumero ?? "";
    const typeDocument = docTypes.find((type) => String(type.id) === documentTypeId);
    const nomNormalise = typeDocument?.nom
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase() ?? "";
    const mots = nomNormalise.split(/[^a-z0-9]+/).filter(Boolean);
    const entite = currentItems.find((item) => String(item.id) === entityId);

    if (!entite || !typeDocument) return "";

    if (targetType === "vehicule") {
      if (mots.includes("cartegrise") || (mots.includes("carte") && mots.includes("grise"))) {
        return "immatriculation" in entite ? entite.immatriculation : "";
      }
      return "";
    }

    if (mots.includes("cin") || mots.includes("cni") || mots.includes("identite")) {
      return "cin" in entite ? entite.cin ?? "" : "";
    }

    return "";
  }

  if (!targetType) return null;

  // Filtrer les types de documents selon la cible sélectionnée
  const filteredDocTypes = docTypes.filter(t =>
    t.cibles?.includes(targetType) || t.cibles?.includes("les_deux")
  );

  function changerTypeDocument(nouveauTypeId: string) {
    setTypeId(nouveauTypeId);
    setSousTypeId("");
    setSousTypes([]);

    const typeDocument = docTypes.find((type) => String(type.id) === nouveauTypeId);
    const dateCalculee = dateAvecDuree(dateEmission, typeDocument);

    if (dateCalculee) {
      setDateValidite(dateCalculee);
      setValiditeAuto(true);
    } else if (validiteAuto) {
      setDateValidite("");
      setValiditeAuto(false);
    }
  }

  function changerDateEmission(nouvelleDate: string) {
    setDateEmission(nouvelleDate);

    const typeDocument = docTypes.find((type) => String(type.id) === typeId);
    const dateCalculee = dateAvecDuree(nouvelleDate, typeDocument);

    if (dateCalculee) {
      setDateValidite(dateCalculee);
      setValiditeAuto(true);
    } else if (validiteAuto) {
      setDateValidite("");
      setValiditeAuto(false);
    }
  }

  const emptyEntityMessage = targetType === "chauffeur"
    ? "Aucun chauffeur trouvé"
    : targetType === "vehicule"
      ? "Aucun véhicule trouvé"
      : "Aucun propriétaire trouvé";
  const statutAffiche = statutDocumentAffiche({
    statut: statutManuel || "valide",
    date_validite: dateValidite || null,
  });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const saisie = new FormData(e.currentTarget);
    const texte = (champ: string) => String(saisie.get(champ) ?? "").trim();
    const nombre = (champ: string) => (texte(champ) ? Number(texte(champ)) : null);
    const dateIso = (champ: string) => texte(champ) || null;

    const body: Record<string, string | number | null | Record<string, unknown>> = {};

    // Champs obligatoires
    body.type_document_id = nombre("type_document_id");
    body.sous_type_id = nombre("sous_type_id");
    body.statut = soumissionProprietaire ? "en_attente" : statutDocumentPourApi(statutAffiche);

    // Champs optionnels
    body.numero = texte("numero") || null;
    body.organisme_emetteur = texte("organisme_emetteur") || null;
    body.date_emission = dateIso("date_emission");
    body.date_validite = dateIso("date_validite");
    body.notes = texte("notes") || null;
    body.chemin_fichier = uploadedFile
      ? {
          chemin: uploadedFile.path,
          nom_original: uploadedFile.originalName || selectedFile?.name || "",
        }
      : editing?.chemin_fichier ?? replacementSource?.chemin_fichier ?? {};

    // Assigner l'ID à la bonne clé selon le type cible
    const idVal = nombre("target_id");
    if (idVal !== null) {
      if (targetType === "chauffeur") body.chauffeur_id = idVal;
      else if (targetType === "vehicule") body.vehicule_id = idVal;
      else if (targetType === "proprietaire") body.proprietaire_id = idVal;
    }

    let enregistre: Document | null = null;
    const statutEnregistre = String(body.statut);
    const nouveauRejet = statutEnregistre === "rejete" && editing?.statut !== "rejete";
    const messageSucces = nouveauRejet
      ? "Document rejeté"
      : soumissionProprietaire && !editing
          ? "Document envoyé pour validation"
      : replacementSource
          ? "Document remplacé"
          : editing
          ? "Document modifié"
          : "Document enregistré";
    const ok = await enregistrement.run(
      async () => {
        if (soumissionProprietaire && !uploadedFile) {
          throw new Error("Veuillez joindre le fichier du document avant l’envoi.");
        }
        if (selectedFile && !uploadedFile) {
          throw new Error("Veuillez terminer l’import du fichier avant d’enregistrer le document.");
        }
        enregistre = editing
          ? await api<Document>(documentsRoutes.detail(editing.id), "PATCH", body)
          : await api<Document>(
              soumissionProprietaire ? documentsRoutes.mesDocuments : documentsRoutes.list,
              "POST",
              body,
            );
      },
      messageSucces,
    );
    if (ok && enregistre) {
      await onSaved?.(enregistre);
      onClose();
    }
  }

  const targetLabel = targetType === "chauffeur" ? "Chauffeur" : targetType === "vehicule" ? "Véhicule" : "Propriétaire";
  const IconMap = { chauffeur: UserRound, vehicule: Car, proprietaire: Users };
  const TargetIcon = IconMap[targetType];
  const existingFileName = typeof replacementSource?.chemin_fichier?.nom_original === "string"
    ? replacementSource.chemin_fichier.nom_original
    : typeof replacementSource?.chemin_fichier?.originalName === "string"
      ? replacementSource.chemin_fichier.originalName
      : "Fichier déjà associé";

  return (
    <FormModal
      size="lg"
      open
      title={soumissionProprietaire && !editing
        ? `Envoyer un document - ${targetLabel}`
        : replacementSource
        ? `Remplacer document (${targetLabel})`
        : editing
          ? `Modifier document (${targetLabel})`
          : `Nouveau document - ${targetLabel}`}
      subtitle={soumissionProprietaire && !editing
        ? "La mairie vérifiera ce document avant de le considérer comme validé."
        : replacementSource
        ? `Le document ${replacementSource.numero || "sans numéro"} sera remplacé après l’enregistrement.`
        : editing
          ? `${editing.numero || "Sans numéro"}`
          : "Veuillez remplir les informations du document."}
      onClose={onClose}
      onSubmit={onSubmit}
      submitLabel={soumissionProprietaire && !editing
        ? "Envoyer pour validation"
        : replacementSource
        ? "Enregistrer le remplacement"
        : editing
          ? "Enregistrer les modifications"
          : "Enregistrer le document"}
      pending={enregistrement.pending}
      formKey={editing?.id ?? (replacementSource ? `remplacement-${replacementSource.id}` : `nouveau-${targetType}`)}
    >
      <div className="space-y-6">
        {/* Badge d'information sur la cible */}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
          <TargetIcon className="size-5 text-primary" />
          <span className="text-sm text-primary font-medium">
            {soumissionProprietaire
              ? "Après l’envoi, la mairie vérifiera ce document avant sa validation."
              : `Document associé à un ${targetLabel.toLowerCase()}`}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {/* Sélection de l'entité spécifique */}
          <div>
            <label className="label">Sélectionner {targetLabel.toLowerCase()} *</label>
            <select
              name={lockTarget ? undefined : "target_id"}
              value={targetId}
              onChange={(e) => {
                const entityId = e.target.value;
                setTargetId(entityId);
                setNumero(numeroAutomatique(entityId, typeId));
              }}
              required
              disabled={lockTarget}
              className="input-field"
            >
              <option value="">
                {loadingEntities
                  ? "Chargement..."
                  : entityError || currentItems.length === 0
                    ? emptyEntityMessage
                    : "-- Choisir --"}
              </option>
              {lockTarget && targetId && (
                <option value={targetId}>
                  {initialTargetLabel ?? `${targetLabel} ${targetId}`}
                </option>
              )}
              {!loadingEntities && !entityError && currentItems.map((item) => (
                <option key={item.id} value={String(item.id)}>
                  {"immatriculation" in item
                    ? `${item.immatriculation} · ${item.identifiant}`
                    : `${item.prenom} ${item.nom.toUpperCase()} · ${item.identifiant}`}
                </option>
              ))}
            </select>
            {lockTarget && <input type="hidden" name="target_id" value={targetId} />}
            {entityError && (
              <p className="alert-error mt-2">
                Erreur lors du chargement : {entityError}
              </p>
            )}
          </div>

          {/* Sélection du type de document */}
          <div>
            <label className="label">Type de document *</label>
            <select
              name="type_document_id"
              value={typeId}
              disabled={Boolean(replacementSource)}
              onChange={(e) => {
                const documentTypeId = e.target.value;
                changerTypeDocument(documentTypeId);
                setNumero(numeroAutomatique(targetId, documentTypeId));
              }}
              required
              className="input-field"
            >
              <option value="" disabled>
                {loadingTypes ? "Chargement..." : filteredDocTypes.length ? "Choisir le type..." : "Aucun type disponible"}
              </option>
              {filteredDocTypes.map((t) => (
                <option key={t.id} value={String(t.id)}>{t.nom}</option>
              ))}
            </select>
            {replacementSource && <input type="hidden" name="type_document_id" value={typeId} />}
          </div>

          {/* Sous-type si applicable */}
          {(sousTypes.length > 0 || loadingSousTypes) && (
            <div>
              <label className="label">Sous-type</label>
              <select
                name="sous_type_id"
                value={sousTypeId}
                onChange={(e) => setSousTypeId(e.target.value)}
                className="input-field"
              >
                <option value="">-- Aucun --</option>
                {loadingSousTypes ? (
                  <option disabled>Chargement...</option>
                ) : (
                  sousTypes.map((st) => (
                    <option key={st.id} value={String(st.id)}>{st.nom}</option>
                  ))
                )}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="label">
            Fichier du document{soumissionProprietaire ? " *" : ""}
          </label>
          {replacementSource && (
            <p className="mb-2 text-sm text-text-muted">
              Fichier actuel : {existingFileName}. Il sera conservé si vous n’en choisissez pas un nouveau.
            </p>
          )}
          <DragDropUpload
            accept={["application/pdf", "image/jpeg", "image/png", "image/webp"]}
            multiple={false}
            autoUpload
            entityType={targetType}
            entityId={targetId}
            uploadEndpoint={soumissionProprietaire ? documentsRoutes.mesDocumentsUpload : undefined}
            onFileSelected={(file) => {
              setSelectedFile(file);
              setUploadedFile(null);
            }}
            onFileRemoved={() => {
              setSelectedFile(null);
              setUploadedFile(null);
            }}
            onUploadComplete={setUploadedFile}
          />
        </div>

        {/* Informations de référence */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Numéro / Référence</label>
            <input
              name="numero"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              placeholder="Ex: AB-123-CD"
              className="input-field"
            />
          </div>
          <div>
            <label className="label">Organisme émetteur</label>
            <input
              name="organisme_emetteur"
              defaultValue={editing?.organisme_emetteur ?? replacementSource?.organisme_emetteur ?? ""}
              placeholder="Mairie, Police, etc."
              className="input-field"
            />
          </div>
          {!soumissionProprietaire && <div>
            <label className="label">Statut *</label>
            <select
              name="statut"
              value={statutManuel}
              onChange={(event) => setStatutManuel(event.target.value)}
              className="input-field"
            >
              <option value="">Automatique selon la date</option>
              <option value="en_attente">En attente de validation</option>
              <option value="archive">Archivé</option>
              <option value="rejete">Rejeté</option>
            </select>
            <p className="mt-1 text-sm text-text-muted">
              Statut calculé : {libelleStatutDocument(statutAffiche)}
            </p>
          </div>}
        </div>

        {/* Dates */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Date d&apos;émission</label>
            <DatePicker
              key={dateEmission}
              name="date_emission"
              defaultValue={dateEmission}
              onChange={changerDateEmission}
            />
          </div>
          <div>
            <label className="label">Date de validité</label>
            <DatePicker
              key={dateValidite}
              name="date_validite"
              defaultValue={dateValidite}
              onChange={(date) => {
                setDateValidite(date);
                setValiditeAuto(false);
              }}
            />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="label">Notes complémentaires</label>
          <textarea
            name="notes"
            rows={3}
            defaultValue={editing?.notes ?? replacementSource?.notes ?? ""}
            placeholder="Informations utiles pour l&apos;administration..."
            className="input-field w-full"
          />
        </div>
      </div>
    </FormModal>
  );
}

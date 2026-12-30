"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Eye, FileCheck2, FileText, Upload } from "lucide-react";
import { StatusBadge } from "@/components/table/cells";
import Skeleton from "@/components/Skeleton";
import DocumentModal from "@/components/documents/DocumentModal";
import DocumentViewer from "@/components/documents/DocumentViewer";
import { formatDate } from "@/lib/api";
import {
  libelleStatutDocument,
  statutDocumentAffiche,
  tonStatutDocument,
} from "@/lib/documentStatus";
import type { CibleDocument, Document, TypeDocument } from "@/types";
import { useDocumentsStore, useTypesDocumentsStore } from "@/stores";

type Cible = Extract<CibleDocument, "chauffeur" | "proprietaire" | "vehicule">;
const LIBELLES: Record<Cible, string> = {
  chauffeur: "chauffeurs",
  proprietaire: "propriétaires",
  vehicule: "véhicules",
};

const GRILLE_PC =
  "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto]";

const BOUTON_ACTION =
  "btn-ghost inline-flex min-h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap px-3 py-2 text-sm lg:min-h-0 lg:flex-none";

function estDocumentIdentite(nom: string) {
  const normalise = nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return normalise.includes("cin") || normalise.includes("cni") || normalise.includes("identite");
}

function dateOuNonRenseigne(date?: string | null): ReactNode {
  return date ? formatDate(date) : <span className="text-text-muted">Non renseigné</span>;
}

export default function DocumentsAdministratifs({
  cible,
  entityId,
  entityIdentifiant,
  numeroIdentite,
  titre,
  documentsDisponibles,
  typesDisponibles,
  chargementExterne = false,
  erreurExterne,
  soumissionProprietaire = false,
  onSaved,
}: {
  cible: Cible;
  entityId: number;
  entityIdentifiant?: string | null;
  numeroIdentite?: string | null;
  titre?: string;
  documentsDisponibles?: Document[];
  typesDisponibles?: TypeDocument[];
  chargementExterne?: boolean;
  erreurExterne?: string;
  soumissionProprietaire?: boolean;
  onSaved?: () => void | Promise<void>;
}) {
  const [selection, setSelection] = useState<TypeDocument | null>(null);
  const [documentAConsulter, setDocumentAConsulter] = useState<Document | null>(null);
  const documentsStore = useDocumentsStore();
  const typesStore = useTypesDocumentsStore((s) => s.items);
  const chargementTypes = useTypesDocumentsStore((s) => s.loading);
  const erreurTypes = useTypesDocumentsStore((s) => s.error);
  const types = typesDisponibles ?? typesStore;
  const lignesDocuments = documentsDisponibles ?? documentsStore.items;
  const enChargementDocuments = documentsDisponibles
    ? chargementExterne
    : documentsStore.loading;

  useEffect(() => {
    if (!typesDisponibles) void useTypesDocumentsStore.getState().fetchAll({ force: true });
    if (!documentsDisponibles) void useDocumentsStore.getState().fetchAll({ force: true });
  }, [typesDisponibles, documentsDisponibles]);

  const typesCible = useMemo(
    () =>
      types.filter(
        (type) =>
          type.actif &&
          ((type.cibles as string[]).includes(cible) ||
            (type.cibles as string[]).includes("les_deux")),
      ),
    [types, cible],
  );
  const { documentsActifs, documentsEnAttente, documentsRejetes } = useMemo(() => {
    const documents = lignesDocuments.filter((document) => {
      const rattachement =
        cible === "chauffeur"
          ? document.chauffeur_id
          : cible === "proprietaire"
            ? document.proprietaire_id
            : document.vehicule_id;
      const identifiant =
        cible === "chauffeur"
          ? document.chauffeur_identifiant
          : cible === "proprietaire"
            ? document.proprietaire_identifiant
            : document.vehicule_identifiant;
      return (
        Number(rattachement) === entityId ||
        (Boolean(entityIdentifiant) && identifiant === entityIdentifiant)
      );
    });
    const remplaces = new Set(
      documents
        .map((document) => document.document_remplace_id)
        .filter((id): id is number => id != null)
        .map(Number),
    );
    const actifs = new Map<number, Document>();
    const enAttente = new Map<number, Document>();
    const rejetes = new Map<number, Document>();
    for (const document of [...documents].sort((a, b) => b.id - a.id)) {
      if (
        document.statut === "remplace" ||
        document.statut === "archive" ||
        remplaces.has(document.id)
      ) {
        continue;
      }
      const typeId = Number(document.type_document_id);
      if (document.statut === "en_attente") {
        if (!enAttente.has(typeId)) enAttente.set(typeId, document);
      } else if (document.statut === "rejete") {
        if (!rejetes.has(typeId)) rejetes.set(typeId, document);
      } else if (!actifs.has(typeId)) {
        actifs.set(typeId, document);
      }
    }
    return { documentsActifs: actifs, documentsEnAttente: enAttente, documentsRejetes: rejetes };
  }, [lignesDocuments, cible, entityId, entityIdentifiant]);

  const erreur =
    erreurExterne || (!documentsDisponibles && documentsStore.error) ||
    (!typesDisponibles && erreurTypes);
  const enChargement = enChargementDocuments || (!typesDisponibles && chargementTypes);

  const enTeteCellule =
    "text-xs font-semibold uppercase tracking-wider text-text-muted";

  return (
    <>
      <section className="card mobile-flat w-full min-w-0 p-0">
        <div className="flex items-center gap-2.5 sm:border-b sm:border-border sm:px-6 sm:py-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
            <FileCheck2 className="size-4" />
          </span>
          <h2 className="card-title min-w-0 break-words">
            {titre ?? "Documents administratifs"}
          </h2>
        </div>

        {erreur ? (
          <p className="alert-error mt-4 break-words sm:mx-6 sm:mt-6 sm:mb-6">{erreur}</p>
        ) : enChargement ? (
          <ul className="mt-4 space-y-3 sm:mt-0 sm:space-y-0">
            {Array.from({ length: 3 }, (_, i) => (
              <li
                key={i}
                className="flex items-center gap-4 rounded-[var(--radius-md)] border border-border bg-surface p-4 sm:rounded-none sm:border-0 sm:border-b sm:border-border sm:px-6 sm:py-5 sm:last:border-b-0"
              >
                <Skeleton className="size-9 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </li>
            ))}
          </ul>
        ) : typesCible.length === 0 ? (
          <p className="mt-4 text-sm text-text-muted sm:mt-0 sm:p-6">
            Aucun type de document n’est configuré pour les {LIBELLES[cible]}.
          </p>
        ) : (
          <>
            {/* En-tête des colonnes : PC uniquement */}
            <div
              className={`hidden border-b border-border bg-background px-6 py-3 lg:grid lg:items-center lg:gap-4 ${GRILLE_PC}`}
            >
              <span className={enTeteCellule}>Document</span>
              <span className={enTeteCellule}>Validité</span>
              <span className={enTeteCellule}>Statut</span>
              <span className={`${enTeteCellule} text-right`}>Actions</span>
            </div>

            <ul className="mt-4 space-y-3 sm:mt-0 sm:space-y-0">
              {typesCible.map((typeDocument) => {
                const idType = Number(typeDocument.id);
                const documentActif = documentsActifs.get(idType);
                const demandeEnAttente = documentsEnAttente.get(idType);
                const documentRejete = documentsRejetes.get(idType);
                const document = documentActif ?? demandeEnAttente ?? documentRejete;
                const numero =
                  document?.numero ||
                  (estDocumentIdentite(typeDocument.nom) ? numeroIdentite : "");
                const statut = document ? statutDocumentAffiche(document) : undefined;
                return (
                  <li
                    key={typeDocument.id}
                    className={`grid grid-cols-2 gap-3 rounded-[var(--radius-md)] border border-border bg-surface p-4 transition-colors lg:items-center lg:gap-4 lg:rounded-none lg:border-0 lg:border-b lg:border-border lg:bg-transparent lg:px-6 lg:py-4 lg:hover:bg-background lg:[&:last-child]:border-b-0 lg:grid ${GRILLE_PC}`}
                  >
                    {/* Document */}
                    <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-1 lg:row-start-1">
                      <div className="flex min-w-0 items-start gap-2">
                        <FileText className="mt-0.5 size-4 shrink-0 text-primary" />
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold text-text-main">
                            {typeDocument.nom}
                          </p>
                          {numero && (
                            <p className="mt-0.5 break-all text-xs text-text-muted">{numero}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Validité */}
                    <div className="col-span-2 min-w-0 text-sm lg:col-span-1 lg:col-start-2 lg:row-start-1">
                      <p className="break-words text-text-main">
                        Émis le : {dateOuNonRenseigne(document?.date_emission)}
                      </p>
                      <p className="break-words text-text-muted">
                        Expire le : {dateOuNonRenseigne(document?.date_validite)}
                      </p>
                    </div>

                    {/* Statut */}
                    <div className="min-w-0 lg:col-span-1 lg:col-start-3 lg:row-start-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <StatusBadge
                          tone={statut ? tonStatutDocument(statut) : "warning"}
                          label={statut ? libelleStatutDocument(statut) : "Manquant"}
                        />
                        {documentActif && demandeEnAttente && (
                          <StatusBadge tone="warning" label="Nouvelle pièce en attente" />
                        )}
                        {documentActif && documentRejete && (
                          <StatusBadge tone="danger" label="Pièce rejetée" />
                        )}
                      </div>
                      {documentActif && documentRejete && documentRejete.notes && (
                        <p className="mt-1 break-words text-xs text-danger">
                          Motif : {documentRejete.notes}
                        </p>
                      )}
                      {document?.statut === "rejete" && document.notes && (
                        <p className="mt-1 break-words text-xs text-danger">
                          Motif : {document.notes}
                        </p>
                      )}
                    </div>

                    {/* Actions : contour discret, pleine place restante sur mobile */}
                    <div className="flex min-w-0 flex-wrap items-stretch justify-end gap-2 lg:col-span-1 lg:col-start-4 lg:row-start-1 lg:justify-self-end">
                      {document && (
                        <>
                          <button
                            type="button"
                            onClick={() => setDocumentAConsulter(document)}
                            className={BOUTON_ACTION}
                          >
                            <Eye className="size-4 shrink-0" />
                            Voir
                          </button>
                          {document.statut !== "en_attente" &&
                            (!soumissionProprietaire || !demandeEnAttente) && (
                              <button
                                type="button"
                                onClick={() => setSelection(typeDocument)}
                                className={BOUTON_ACTION}
                              >
                                <Upload className="size-4 shrink-0" />
                                {document.statut === "rejete" ? "Renvoyer" : "Remplacer"}
                              </button>
                            )}
                        </>
                      )}
                      {documentActif && demandeEnAttente && (
                        <button
                          type="button"
                          onClick={() => setDocumentAConsulter(demandeEnAttente)}
                          className={BOUTON_ACTION}
                        >
                          <Eye className="size-4 shrink-0" />
                          Voir la demande
                        </button>
                      )}
                      {documentActif && documentRejete && (
                        <button
                          type="button"
                          onClick={() => setDocumentAConsulter(documentRejete)}
                          className={BOUTON_ACTION}
                        >
                          <Eye className="size-4 shrink-0" />
                          Voir le document rejeté
                        </button>
                      )}
                      {!document && (
                        <button
                          type="button"
                          onClick={() => setSelection(typeDocument)}
                          className={BOUTON_ACTION}
                        >
                          <Upload className="size-4 shrink-0" />
                          Ajouter
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
      {selection && (
        <DocumentModal
          key={`${cible}-${entityId}-${selection.id}`}
          document={null}
          targetType={cible}
          initialTargetId={entityId}
          initialTypeId={selection.id}
          initialTargetLabel={entityIdentifiant ?? `${targetLabelPour(cible)} ${entityId}`}
          initialNumero={
            documentsActifs.get(Number(selection.id))?.numero ??
            (estDocumentIdentite(selection.nom) ? numeroIdentite ?? "" : "")
          }
          lockTarget
          soumissionProprietaire={soumissionProprietaire}
          replacementSource={documentsActifs.get(Number(selection.id))}
          onClose={() => setSelection(null)}
          onSaved={async () => {
            setSelection(null);
            if (onSaved) await onSaved();
            else if (!documentsDisponibles)
              await useDocumentsStore.getState().fetchAll({ force: true });
          }}
        />
      )}
      {documentAConsulter && (
        <DocumentViewer
          document={documentAConsulter}
          onClose={() => setDocumentAConsulter(null)}
        />
      )}
    </>
  );
}

function targetLabelPour(cible: Cible) {
  if (cible === "chauffeur") return "Chauffeur";
  if (cible === "proprietaire") return "Propriétaire";
  return "Véhicule";
}

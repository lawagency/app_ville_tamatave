"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, FileCheck2, FileText, Upload } from "lucide-react";
import { Carte } from "@/components/fiche/FicheElements";
import { StatusBadge } from "@/components/table/cells";
import { SkeletonRows } from "@/components/Skeleton";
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

function estDocumentIdentite(nom: string) {
  const normalise = nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return normalise.includes("cin") || normalise.includes("cni") || normalise.includes("identite");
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

  return (
    <>
      <Carte titre={titre ?? "Documents administratifs"} icon={FileCheck2}>
        {erreurExterne || (!documentsDisponibles && documentsStore.error) || (!typesDisponibles && erreurTypes) ? (
          <p className="alert-error m-6">
            {erreurExterne ?? documentsStore.error ?? erreurTypes}
          </p>
        ) : enChargementDocuments || (!typesDisponibles && chargementTypes) ? (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th scope="col">Document</th>
                  <th scope="col">Validité</th>
                  <th scope="col">Statut</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <SkeletonRows colonnes={4} lignes={3} />
              </tbody>
            </table>
          </div>
        ) : typesCible.length === 0 ? (
          <p className="p-6 text-sm text-text-muted">
            Aucun type de document n’est configuré pour les {LIBELLES[cible]}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th scope="col">Document</th>
                  <th scope="col">Validité</th>
                  <th scope="col">Statut</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {typesCible.map((typeDocument) => {
                  const idType = Number(typeDocument.id);
                  const documentActif = documentsActifs.get(idType);
                  const demandeEnAttente = documentsEnAttente.get(idType);
                  const documentRejete = documentsRejetes.get(idType);
                  const document = documentActif ?? demandeEnAttente ?? documentRejete;
                  const numero = document?.numero ||
                    (estDocumentIdentite(typeDocument.nom) ? numeroIdentite : "");
                  const statut = document ? statutDocumentAffiche(document) : undefined;
                  return (
                    <tr key={typeDocument.id}>
                      <td>
                        <span className="flex items-center gap-2 font-semibold">
                          <FileText className="size-4 shrink-0 text-primary" />
                          {typeDocument.nom}
                        </span>
                        {numero && <span className="mt-1 block text-text-muted">{numero}</span>}
                      </td>
                      <td>
                        <span className="block">
                          Émis le : {document?.date_emission ? formatDate(document.date_emission) : "—"}
                        </span>
                        <span className="block text-text-muted">
                          Expire le : {document?.date_validite ? formatDate(document.date_validite) : "—"}
                        </span>
                      </td>
                      <td>
                        <StatusBadge
                          tone={statut ? tonStatutDocument(statut) : "warning"}
                          label={statut ? libelleStatutDocument(statut) : "Manquant"}
                        />
                        {documentActif && demandeEnAttente && (
                          <div className="mt-1">
                            <StatusBadge tone="warning" label="Nouvelle pièce en attente" />
                          </div>
                        )}
                        {documentActif && documentRejete && (
                          <div className="mt-1">
                            <StatusBadge tone="danger" label="Pièce rejetée" />
                            {documentRejete.notes && (
                              <p className="mt-1 max-w-xs text-xs text-danger">
                                Motif : {documentRejete.notes}
                              </p>
                            )}
                          </div>
                        )}
                        {document?.statut === "rejete" && document.notes && (
                          <p className="mt-1 max-w-xs text-xs text-danger">
                            Motif : {document.notes}
                          </p>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          {document && (
                            <>
                              <button
                                type="button"
                                onClick={() => setDocumentAConsulter(document)}
                                className="btn-ghost inline-flex items-center gap-2"
                              >
                                <Eye className="size-4" />
                                Voir
                              </button>
                              {document.statut !== "en_attente" &&
                                (!soumissionProprietaire || !demandeEnAttente) && (
                                <button
                                  type="button"
                                  onClick={() => setSelection(typeDocument)}
                                  className="btn-primary inline-flex items-center gap-2"
                                >
                                  <Upload className="size-4" />
                                  {document.statut === "rejete" ? "Renvoyer" : "Remplacer"}
                                </button>
                              )}
                            </>
                          )}
                          {documentActif && demandeEnAttente && (
                            <button
                              type="button"
                              onClick={() => setDocumentAConsulter(demandeEnAttente)}
                              className="btn-ghost inline-flex items-center gap-2"
                            >
                              <Eye className="size-4" />
                              Voir la demande
                            </button>
                          )}
                          {documentActif && documentRejete && (
                            <button
                              type="button"
                              onClick={() => setDocumentAConsulter(documentRejete)}
                              className="btn-ghost inline-flex items-center gap-2"
                            >
                              <Eye className="size-4" />
                              Voir le document rejeté
                            </button>
                          )}
                          {!document && (
                            <button
                              type="button"
                              onClick={() => setSelection(typeDocument)}
                              className="btn-primary inline-flex items-center gap-2"
                            >
                              <Upload className="size-4" />
                              Uploader
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Carte>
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
            else if (!documentsDisponibles) await useDocumentsStore.getState().fetchAll({ force: true });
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

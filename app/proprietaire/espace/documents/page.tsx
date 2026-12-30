"use client";

import { useCallback, useEffect, useState } from "react";
import { History } from "lucide-react";
import { FilterTabs } from "@/components/ui";
import DocumentsAdministratifs from "@/components/documents/DocumentsAdministratifs";
import DocumentHistoryList from "@/components/documents/DocumentHistoryList";
import { api } from "@/lib/api";
import { documentsRoutes } from "@/lib/apiRoutes";
import type { Document, TypeDocument } from "@/types";
import { useMaFicheStore } from "@/stores";

type ApiList<T> = T[] | { data?: T[] };

function listFromResponse<T>(response: ApiList<T>): T[] {
  return Array.isArray(response) ? response : response.data ?? [];
}

export default function DocumentsPage() {
  const fiche = useMaFicheStore((s) => s.fiche);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [types, setTypes] = useState<TypeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [onglet, setOnglet] = useState<"documents" | "historique">("documents");

  const charger = useCallback(async () => {
    if (!fiche?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(undefined);
    try {
      const [documentsResponse, typesResponse] = await Promise.all([
        api<ApiList<Document>>(documentsRoutes.mesDocuments),
        api<ApiList<TypeDocument>>(documentsRoutes.mesDocumentsTypes),
      ]);
      setDocuments(listFromResponse(documentsResponse));
      setTypes(listFromResponse(typesResponse));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible de charger vos documents.");
      setDocuments([]);
      setTypes([]);
    } finally {
      setLoading(false);
    }
  }, [fiche?.id]);

  useEffect(() => {
    void Promise.resolve().then(charger);
  }, [charger]);

  // Un seul padding de page (celui de l'espace) : tous les enfants sont w-full min-w-0,
  // sans marge, padding horizontal ni bordure pleine largeur en double.
  return (
    <div className="w-full min-w-0 space-y-4">
      <div className="w-full min-w-0">
        <h1 className="page-title">Mes documents</h1>
        <p className="mt-1 text-sm text-text-muted">
          Consultez et transmettez les documents de votre dossier.
        </p>
      </div>

      <div className="w-full min-w-0">
        <FilterTabs
          className="w-full"
          value={onglet}
          onChange={setOnglet}
          tabs={[
            { key: "documents", label: "Documents", count: documents.length, tone: "primary" },
            { key: "historique", label: "Historique", tone: "muted" },
          ]}
        />
      </div>

      {onglet === "documents" ? (
        <div className="w-full min-w-0 space-y-4">
          {!fiche ? (
            <p className="w-full min-w-0 text-sm text-text-muted">
              Chargement de votre fiche...
            </p>
          ) : error ? (
            <p className="alert-error w-full min-w-0 break-words">{error}</p>
          ) : (
            <DocumentsAdministratifs
              cible="proprietaire"
              entityId={fiche.id}
              entityIdentifiant={fiche.identifiant}
              numeroIdentite={fiche.cin}
              titre="Mes documents administratifs"
              documentsDisponibles={documents}
              typesDisponibles={types}
              chargementExterne={loading}
              soumissionProprietaire
              onSaved={charger}
            />
          )}
        </div>
      ) : (
        <section className="w-full min-w-0 space-y-3">
          <h2 className="flex w-full min-w-0 items-center gap-2 font-semibold text-text-main">
            <History className="size-4 shrink-0 text-primary" />
            <span className="min-w-0 break-words">Historique de mes documents</span>
          </h2>
          {fiche ? (
            <DocumentHistoryList
              alignerPage
              endpoint={documentsRoutes.historiqueEntite("proprietaire", fiche.id)}
            />
          ) : (
            <p className="w-full min-w-0 text-sm text-text-muted">
              Chargement de votre fiche...
            </p>
          )}
        </section>
      )}
    </div>
  );
}

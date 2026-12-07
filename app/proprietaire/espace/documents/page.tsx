"use client";

import { useCallback, useEffect, useState } from "react";
import { History } from "lucide-react";
import { FilterTabs, PageHeader } from "@/components/ui";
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

  return (
    <>
      <PageHeader
        title="Mes documents"
        subtitle="Consultez et transmettez les documents de votre dossier."
      />

      <div className="mb-4">
        <FilterTabs
          value={onglet}
          onChange={setOnglet}
          tabs={[
            { key: "documents", label: "Documents", count: documents.length, tone: "primary" },
            { key: "historique", label: "Historique", tone: "muted" },
          ]}
        />
      </div>

      {onglet === "documents" ? (
        <div className="space-y-4">
          {!fiche ? (
            <p className="card text-sm text-text-muted">Chargement de votre fiche...</p>
          ) : error ? (
            <p className="alert-error">{error}</p>
          ) : (
            <>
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
            </>
          )}
        </div>
      ) : (
        <section className="card p-0">
          <h2 className="flex items-center gap-2 border-b border-border p-5 font-semibold">
            <History className="size-4 text-primary" />
            Historique de mes documents
          </h2>
          {fiche ? (
            <DocumentHistoryList endpoint={documentsRoutes.historiqueEntite("proprietaire", fiche.id)} />
          ) : (
            <p className="p-6 text-sm text-text-muted">Chargement de votre fiche...</p>
          )}
        </section>
      )}
    </>
  );
}

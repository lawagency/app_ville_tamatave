"use client";

import { useState } from "react";
import { FileText, History, Plus } from "lucide-react";
import {
  CellTitle,
  DataTable,
  FilterTabs,
  PageHeader,
  StatusDot,
  type Column,
} from "@/components/ui";
import DocumentModal from "@/components/documents/DocumentModal";
import DocumentHistoryList from "@/components/documents/DocumentHistoryList";
import { useEntityDocuments } from "@/components/documents/useEntityDocuments";
import { formatDate } from "@/lib/api";
import { documentsRoutes } from "@/lib/apiRoutes";
import { useMaFicheChauffeurStore } from "@/stores";
import type { Document } from "@/types";

export default function DocumentsPage() {
  const fiche = useMaFicheChauffeurStore((s) => s.fiche);
  const { documents, loading, error, refresh } = useEntityDocuments("chauffeur", fiche?.id);
  const [modaleDocument, setModaleDocument] = useState<Document | null | undefined>(undefined);
  const [onglet, setOnglet] = useState<"documents" | "historique">("documents");
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const columns: Column<Document>[] = [
    {
      label: "Type / Numéro",
      render: (d) => (
        <CellTitle
          title={d.type_document_nom ?? "Document"}
          subtitle={d.numero ? <code>{d.numero}</code> : "Sans numéro"}
          icon={<FileText className="size-5" />}
        />
      ),
    },
    {
      label: "Organisme",
      render: (d) => d.organisme_emetteur || "—",
    },
    {
      label: "Validité",
      render: (d) =>
        d.date_validite ? (
          <div className="flex items-center gap-1.5 text-sm">
            <span>{formatDate(d.date_validite)}</span>
            {d.statut === "expire" && <span className="text-danger">(Expiré)</span>}
          </div>
        ) : (
          <span className="text-sm text-text-muted">Permanente</span>
        ),
    },
    {
      label: "Statut",
      render: (d) => {
        const toneMap: Record<string, "success" | "danger" | "warning" | "muted"> = {
          valide: "success",
          expire: "danger",
          remplace: "warning",
          archive: "muted",
          rejete: "danger",
        };
        const labelMap: Record<string, string> = {
          valide: "Valide",
          expire: "Expiré",
          remplace: "Remplacé",
          archive: "Archivé",
          rejete: "Rejeté",
        };
        return (
          <StatusDot
            tone={toneMap[d.statut] ?? "muted"}
            label={labelMap[d.statut] ?? d.statut}
          />
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Mes documents"
        subtitle="Vos documents administratifs (permis, cartes grises, autorisations...)"
        action={
          <button
            onClick={() => setModaleDocument(null)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="size-4" />
            Nouveau document
          </button>
        }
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
        <DataTable
          loading={loading}
          error={error}
          rows={documents}
          columns={columns}
        />
      ) : (
        <section className="card p-0">
          <h2 className="flex items-center gap-2 border-b border-border p-5 font-semibold">
            <History className="size-4 text-primary" />
            Historique de mes documents
          </h2>
          {fiche ? (
            <DocumentHistoryList
              endpoint={documentsRoutes.historiqueEntite("chauffeur", fiche.id)}
              refreshKey={historyRefreshKey}
            />
          ) : (
            <p className="p-6 text-sm text-text-muted">Chargement de votre fiche...</p>
          )}
        </section>
      )}

      {modaleDocument !== undefined && (
        <DocumentModal
          document={modaleDocument}
          targetType="chauffeur"
          onClose={() => setModaleDocument(undefined)}
          onSaved={async () => {
            await refresh();
            setHistoryRefreshKey((key) => key + 1);
            setModaleDocument(undefined);
          }}
        />
      )}
    </>
  );
}
"use client";

import { useEffect, useState } from "react";
import { Eye, LoaderCircle } from "lucide-react";
import { api, formatDate, formatDateTime } from "@/lib/api";
import { useAction } from "@/lib/useAction";
import Pagination from "@/components/table/Pagination";

export type DocumentHistoryEntry = {
  id: number;
  document_id?: number;
  action: string;
  ancienne_valeur?: Record<string, unknown> | null;
  nouvelle_valeur?: Record<string, unknown> | null;
  historique_date?: string;
  created_at?: string;
  date_remplacement?: string | null;
  remplace_par_numero?: string | null;
  type_document_id?: number;
  type_document_nom?: string;
  numero?: string | null;
  statut?: string;
  date_emission?: string | null;
  date_validite?: string | null;
  chemin_fichier?: Record<string, unknown> | null;
  chauffeur_id?: number | null;
  vehicule_id?: number | null;
  proprietaire_id?: number | null;
  chauffeur_identifiant?: string | null;
  vehicule_identifiant?: string | null;
  proprietaire_identifiant?: string | null;
};

type DocumentHistoryResponse =
  | DocumentHistoryEntry[]
  | { data?: DocumentHistoryEntry[] };

type DocumentHistoryListProps = {
  endpoint?: string;
  entries?: DocumentHistoryEntry[];
  loading?: boolean;
  error?: string;
  refreshKey?: number;
  onViewDocument?: (documentId: number) => Promise<void>;
  /** Aligne les messages et le tableau sur le padding de la page, sans marge ni cadre en double. */
  alignerPage?: boolean;
};

export default function DocumentHistoryList({
  endpoint,
  entries: entriesProp,
  loading: loadingProp,
  error: errorProp,
  refreshKey = 0,
  onViewDocument,
  alignerPage = false,
}: DocumentHistoryListProps) {
  const [entriesState, setEntries] = useState<DocumentHistoryEntry[]>([]);
  const [loadingState, setLoading] = useState(Boolean(endpoint));
  const [errorState, setError] = useState<string>();
  const [page, setPage] = useState(1);
  const openingDocument = useAction();

  useEffect(() => {
    if (!endpoint) return;
    let cancelled = false;
    const fetchHistory = async () => {
      setLoading(true);
      setError(undefined);
      try {
        const response = await api<DocumentHistoryResponse>(endpoint);
        const rows = Array.isArray(response) ? response : response.data ?? [];
        if (!cancelled) {
          setEntries(rows);
          setError(undefined);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Impossible de charger l’historique des documents.");
          setEntries([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void Promise.resolve().then(fetchHistory);
    return () => {
      cancelled = true;
    };
  }, [endpoint, refreshKey]);

  const entries = [...(entriesProp ?? entriesState)].sort((a, b) => {
    const dateA = a.historique_date ?? a.created_at ?? "";
    const dateB = b.historique_date ?? b.created_at ?? "";
    return Date.parse(dateB) - Date.parse(dateA);
  });
  const loading = loadingProp ?? (entriesProp ? false : loadingState);
  const error = errorProp ?? errorState;
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
  const pageActuelle = Math.min(page, pageCount);
  const lignes = entries.slice((pageActuelle - 1) * pageSize, pageActuelle * pageSize);

  if (loading) {
    return (
      <p className={alignerPage ? "text-sm text-text-muted" : "p-6 text-sm text-text-muted"}>
        Chargement de l’historique des documents...
      </p>
    );
  }
  if (error) {
    return (
      <p
        className={
          alignerPage ? "alert-error w-full min-w-0 break-words" : "alert-error m-6"
        }
      >
        {error}
      </p>
    );
  }
  if (entries.length === 0) {
    return (
      <p className={alignerPage ? "text-sm text-text-muted" : "p-6 text-sm text-text-muted"}>
        Aucun historique de document.
      </p>
    );
  }

  const status = (entry: DocumentHistoryEntry, snapshot: Record<string, unknown>) => {
    if (entry.action === "remplacement") return "remplace";
    if (entry.action === "rejet") return "rejete";
    const valeur = entry.statut ?? snapshot.statut;
    return typeof valeur === "string" ? valeur : "";
  };
  const statusBadge = (value: string) => {
    const config: Record<string, { label: string; className: string }> = {
      en_attente: { label: "En attente de validation", className: "badge-warning" },
      valide: { label: "Valide", className: "badge-success" },
      expire: { label: "Expiré", className: "badge-danger" },
      remplace: { label: "Remplacé", className: "badge-warning" },
      rejete: { label: "Rejeté", className: "badge-danger" },
      archive: { label: "Archivé", className: "badge-muted" },
    };
    const badge = config[value] ?? { label: value || "Inconnu", className: "badge-muted" };
    return <span className={`badge ${badge.className}`}>{badge.label}</span>;
  };

  return (
    <>
      <div
        className={
          alignerPage
            ? "w-full min-w-0 overflow-x-auto rounded-[var(--radius-lg)] border border-border bg-surface"
            : "overflow-x-auto"
        }
      >
        <table className="table-base">
          <thead className="sticky top-0 z-10">
            <tr>
              <th scope="col">Type / numéro</th>
              <th scope="col">Entité</th>
              <th scope="col">Validité</th>
              <th scope="col">Remplacement / enregistrement</th>
              <th scope="col">Statut</th>
              {onViewDocument && <th scope="col" className="text-right">Document</th>}
            </tr>
          </thead>
          <tbody>
      {lignes.map((entry) => {
        const ancienne = entry.ancienne_valeur ?? {};
        const nouvelle = entry.nouvelle_valeur ?? {};
        const snapshot = entry.action === "remplacement" ? ancienne : nouvelle;
        const valeur = (key: string) =>
          entry[key as keyof DocumentHistoryEntry] ?? snapshot[key] ?? ancienne[key] ?? nouvelle[key];
        const nomType = valeur("type_document_nom");
        const numero = valeur("numero");
        const dateEmission = valeur("date_emission");
        const dateValidite = valeur("date_validite");
        const statut = status(entry, snapshot);
        const date = entry.historique_date ?? entry.created_at;
        const dateRemplacement = entry.date_remplacement ??
          (typeof nouvelle.date_remplacement === "string"
            ? nouvelle.date_remplacement
            : entry.action === "remplacement"
              ? date
              : undefined);
        const rattachement = entry.vehicule_identifiant || entry.vehicule_id || nouvelle.vehicule_id || ancienne.vehicule_id
          ? {
              identifiant: entry.vehicule_identifiant ?? "—",
              type: "Véhicule",
            }
          : entry.chauffeur_identifiant || entry.chauffeur_id || nouvelle.chauffeur_id || ancienne.chauffeur_id
            ? {
                identifiant: entry.chauffeur_identifiant ?? "—",
                type: "Chauffeur",
              }
            : entry.proprietaire_identifiant || entry.proprietaire_id || nouvelle.proprietaire_id || ancienne.proprietaire_id
              ? {
                  identifiant: entry.proprietaire_identifiant ?? "—",
                  type: "Propriétaire",
                }
              : { identifiant: "—", type: "—" };

        return (
          <tr key={`${entry.id}-${entry.document_id ?? ""}-${date ?? entry.id}`}>
            <td>
              <span className="font-semibold text-text-main">
                {typeof nomType === "string" ? nomType : "Document"}
              </span>
              {typeof numero === "string" && numero && (
                <span className="block text-text-muted">{numero}</span>
              )}
            </td>
            <td>
              <span>{rattachement.identifiant}</span>
              <span className="block text-xs text-text-muted">{rattachement.type}</span>
            </td>
            <td>
              <span className="block">Émis le : {typeof dateEmission === "string" ? formatDate(dateEmission) : "—"}</span>
              <span className="block text-text-muted">Expiré le : {typeof dateValidite === "string" ? formatDate(dateValidite) : "—"}</span>
            </td>
            <td>
              {formatDateTime(entry.action === "remplacement" ? dateRemplacement : date)}
            </td>
            <td>{statusBadge(statut)}</td>
            {onViewDocument && (
              <td className="text-right">
                <button
                  type="button"
                  className="btn-ghost inline-flex items-center gap-2"
                  disabled={openingDocument.pending || !entry.document_id}
                  onClick={() => {
                    const documentId = entry.document_id;
                    if (documentId) void openingDocument.run(() => onViewDocument(documentId));
                  }}
                >
                  {openingDocument.pending ? <LoaderCircle className="size-4 animate-spin" /> : <Eye className="size-4" />}
                  Voir
                </button>
              </td>
            )}
          </tr>
        );
      })}
          </tbody>
        </table>
      </div>
      {entries.length > pageSize && (
        <div
          className={`flex items-center justify-between gap-4 border-t border-border ${
            alignerPage ? "px-4 py-3" : "px-6 py-4"
          }`}
        >
          <p className="text-sm text-text-muted">
            {entries.length} document{entries.length > 1 ? "s" : ""}
          </p>
          <Pagination page={pageActuelle} pageCount={pageCount} onChange={setPage} />
        </div>
      )}
    </>
  );
}

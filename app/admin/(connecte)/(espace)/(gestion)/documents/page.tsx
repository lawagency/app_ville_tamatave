"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X, Check } from "lucide-react";
import {
  FileText,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Calendar,
  Building,
  User,
  Car,
  Upload,
  FileType,
  RefreshCw,
} from "lucide-react";
import Modal, { ConfirmDialog } from "@/components/Modal";
import {
  CellTitle,
  DataTable,
  FilterTabs,
  PageHeader,
  RowActions,
  StatusDot,
  type Column,
} from "@/components/ui";
import DocumentModal from "@/components/documents/DocumentModal";
import DocumentViewer from "@/components/documents/DocumentViewer";
import DragDropUpload from "@/components/documents/DragDropUpload";
import PDFGenerator from "@/components/documents/PDFGenerator";
import DocumentHistoryList, { type DocumentHistoryEntry } from "@/components/documents/DocumentHistoryList";
import { api, formatDate } from "@/lib/api";
import { documentsRoutes } from "@/lib/apiRoutes";
import {
  libelleStatutDocument,
  statutDocumentAffiche,
  tonStatutDocument,
} from "@/lib/documentStatus";
import { useAction } from "@/lib/useAction";
import type { Document } from "@/types";
import { useAuthStore, useDocumentsStore } from "@/stores";

type Filtre = "tous" | "valide" | "expire" | "historique";
type ApiDocumentHistory = DocumentHistoryEntry[] | { data?: DocumentHistoryEntry[] };

const FILTRES: Record<Exclude<Filtre, "historique">, (d: Document) => boolean> = {
  tous: (d) => statutDocumentAffiche(d) !== "remplace",
  valide: (d) => ["valide", "bientot_expire"].includes(statutDocumentAffiche(d)),
  expire: (d) => statutDocumentAffiche(d) === "expire",
};

export default function DocumentsPage() {
  const documents = useDocumentsStore();
  const peutValiderDocuments = useAuthStore((s) =>
    s.user?.role === "super_admin" || s.user?.permissions?.documents?.modifier === true,
  );
  const [search, setSearch] = useState("");
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [modaleDocument, setModaleDocument] = useState<Document | null | undefined>(undefined);
  const [replacementDocument, setReplacementDocument] = useState<Document | null>(null);
  const [selectedType, setSelectedType] = useState<"chauffeur" | "vehicule" | "proprietaire" | undefined>();
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [deleting, setDeleting] = useState<Document | null>(null);
  const [documentARejeter, setDocumentARejeter] = useState<Document | null>(null);
  const [motifRejet, setMotifRejet] = useState("");
  const [viewingDocument, setViewingDocument] = useState<Document | null>(null);
  const [generatingPdfFor, setGeneratingPdfFor] = useState<Document | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [historique, setHistorique] = useState<DocumentHistoryEntry[]>([]);
  const [historiqueLoading, setHistoriqueLoading] = useState(false);
  const [historiqueError, setHistoriqueError] = useState<string>();
  const [historiqueOffset, setHistoriqueOffset] = useState(0);
  const [historiquePage, setHistoriquePage] = useState(0);
  const [historiqueRefreshKey, setHistoriqueRefreshKey] = useState(0);
  const suppression = useAction();
  const moderation = useAction();
  const typeSelectorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    useDocumentsStore.getState().fetchAll();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchHistory = async () => {
      setHistoriqueLoading(true);
      setHistoriqueError(undefined);
      try {
        const response = await api<ApiDocumentHistory>(
          `${documentsRoutes.historiqueListe}?limit=100&offset=${historiqueOffset}`,
        );
        if (!cancelled) {
          setHistorique(Array.isArray(response) ? response : response.data ?? []);
        }
      } catch (e) {
        if (!cancelled) {
          setHistoriqueError(e instanceof Error ? e.message : "Impossible de charger l’historique des documents.");
          setHistorique([]);
        }
      } finally {
        if (!cancelled) setHistoriqueLoading(false);
      }
    };

    void Promise.resolve().then(fetchHistory);
    return () => {
      cancelled = true;
    };
  }, [historiqueOffset, historiqueRefreshKey]);

  useEffect(() => {
    if (!showTypeSelector) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!typeSelectorRef.current?.contains(event.target as Node)) {
        setShowTypeSelector(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [showTypeSelector]);

  const q = search.trim().toLowerCase();
  const compact = q.replace(/\s/g, "");
  const trouves = documents.items.filter((d) => {
    const num = (d.numero ?? "").toLowerCase().replace(/\s/g, "");
    const type = (d.type_document_nom ?? "").toLowerCase();
    const org = (d.organisme_emetteur ?? "").toLowerCase();
    const chauf = (d.chauffeur_nom ?? "").toLowerCase();
    const veh = (d.vehicule_immatriculation ?? "").toLowerCase();
    const prop = (d.proprietaire_nom ?? "").toLowerCase();
    return (
      num.includes(compact) ||
      type.includes(q) ||
      org.includes(q) ||
      chauf.includes(q) ||
      veh.includes(q) ||
      prop.includes(q)
    );
  });

  const rows = filtre === "historique" ? [] : trouves.filter(FILTRES[filtre]);
  const compte = (f: Exclude<Filtre, "historique">) => trouves.filter(FILTRES[f]).length;
  const historiqueTrouve = historique.filter((entry) => {
    if (!q) return true;
    const searchable = [
      entry.action,
      entry.type_document_nom,
      entry.numero,
      entry.chauffeur_identifiant,
      entry.proprietaire_identifiant,
      entry.vehicule_identifiant,
      JSON.stringify(entry.ancienne_valeur ?? {}),
      JSON.stringify(entry.nouvelle_valeur ?? {}),
    ];
    return searchable.some((value) => value?.toLowerCase().includes(q));
  });
  const remplacementTargetType = replacementDocument?.chauffeur_id
    ? "chauffeur"
    : replacementDocument?.vehicule_id
      ? "vehicule"
      : replacementDocument?.proprietaire_id
        ? "proprietaire"
        : undefined;
  const modalTargetType = selectedType ?? (
    remplacementTargetType ??
    (modaleDocument?.chauffeur_id
      ? "chauffeur"
      : modaleDocument?.vehicule_id
        ? "vehicule"
        : modaleDocument?.proprietaire_id
          ? "proprietaire"
          : modaleDocument?.type_document_cibles?.[0])
  );

  async function onDelete() {
    if (!deleting) return;
    const ok = await suppression.run(
      () => documents.remove(deleting.id),
      `Document ${deleting.numero ?? deleting.id} supprimé`,
    );
    if (ok) setDeleting(null);
  }

  async function validerDocument(document: Document) {
    const ok = await moderation.run(
      () => api(documentsRoutes.valider(document.id), "PATCH"),
      "Document validé",
    );
    if (ok) await useDocumentsStore.getState().fetchAll({ force: true });
  }

  async function rejeterDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!documentARejeter || !motifRejet.trim()) return;
    const ok = await moderation.run(
      () => api(documentsRoutes.rejeter(documentARejeter.id), "PATCH", { motif: motifRejet.trim() }),
      "Document rejeté",
    );
    if (ok) {
      await useDocumentsStore.getState().fetchAll({ force: true });
      setDocumentARejeter(null);
      setMotifRejet("");
    }
  }

  const handleUploadComplete = () => {
    useDocumentsStore.getState().fetchAll({ force: true });
    setShowUpload(false);
  };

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
      label: "Émetteur",
      render: (d) => d.organisme_emetteur || "—",
    },
    {
      label: "Rattaché à",
      render: (d) => {
        if (d.vehicule_id || d.vehicule_identifiant || d.vehicule_immatriculation) {
          return (
            <div className="flex items-start gap-1.5">
              <Car className="size-4 text-text-muted" />
              <span>
                <span className="block">{d.vehicule_immatriculation || d.vehicule_identifiant || "—"}</span>
                <span className="block text-xs text-text-muted">Véhicule</span>
              </span>
            </div>
          );
        }
        if (d.chauffeur_id || d.chauffeur_identifiant || d.chauffeur_nom) {
          return (
            <div className="flex items-start gap-1.5">
              <User className="size-4 text-text-muted" />
              <span>
                <span className="block">{d.chauffeur_nom || d.chauffeur_identifiant || "—"}</span>
                <span className="block text-xs text-text-muted">Chauffeur</span>
              </span>
            </div>
          );
        }
        if (d.proprietaire_id || d.proprietaire_identifiant || d.proprietaire_nom) {
          return (
            <div className="flex items-start gap-1.5">
              <Building className="size-4 text-text-muted" />
              <span>
                <span className="block">{d.proprietaire_nom || d.proprietaire_identifiant || "—"}</span>
                <span className="block text-xs text-text-muted">Propriétaire</span>
              </span>
            </div>
          );
        }
        return <span className="text-text-muted">—</span>;
      },
    },
    {
      label: "Validité",
      render: (d) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <Calendar className="size-4 text-text-muted" />
            <span>Émis le : {d.date_emission ? formatDate(d.date_emission) : "-"}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="size-4 text-text-muted" />
            <span>Expiré le : {d.date_validite ? formatDate(d.date_validite) : "-"}</span>
          </div>
        </div>
      ),
    },
    {
      label: "Statut",
      render: (d) => {
        const statut = statutDocumentAffiche(d);
        return (
          <div className="space-y-1">
            <StatusDot
              tone={tonStatutDocument(statut)}
              label={libelleStatutDocument(statut)}
            />
            {statut === "rejete" && d.notes && (
              <p className="max-w-xs text-xs text-danger">Motif : {d.notes}</p>
            )}
          </div>
        );
      },
    },
    {
      label: "Actions",
      align: "right",
      render: (d) => (
        <RowActions
          actions={[
            {
              label: "Voir",
              icon: Eye,
              onClick: () => setViewingDocument(d),
            },
            {
              label: "Valider",
              icon: Check,
              visible: peutValiderDocuments && d.statut === "en_attente",
              onClick: () => void validerDocument(d),
            },
            {
              label: "Rejeter",
              icon: X,
              variant: "danger",
              visible: peutValiderDocuments && d.statut === "en_attente",
              onClick: () => {
                setDocumentARejeter(d);
                setMotifRejet("");
              },
            },
            {
              label: "Modifier",
              icon: Pencil,
              onClick: () => {
                setSelectedType(undefined);
                setModaleDocument(d);
              },
            },
            {
              label: "Remplacer",
              icon: RefreshCw,
              visible: ["valide", "bientot_expire", "expire"].includes(statutDocumentAffiche(d)) &&
                Boolean(d.chauffeur_id || d.vehicule_id || d.proprietaire_id),
              onClick: () => {
                setSelectedType(undefined);
                setReplacementDocument(d);
                setModaleDocument(null);
              },
            },
            {
              label: "Générer PDF",
              icon: FileType,
              onClick: () => setGeneratingPdfFor(d),
            },
            {
              label: "Supprimer",
              icon: Trash2,
              variant: "danger",
              onClick: () => setDeleting(d),
            },
          ]}
        />
      ),
    },
  ];

  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <FilterTabs
        value={filtre}
        onChange={setFiltre}
        tabs={[
          { key: "tous", label: "Tous", count: compte("tous"), tone: "primary" },
          { key: "valide", label: "Valides", count: compte("valide"), tone: "success" },
          { key: "expire", label: "Expirés", count: compte("expire"), tone: "danger" },
          { key: "historique", label: "Historique", tone: "muted" },
        ]}
      />
      <div className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Numéro, type, émetteur, véhicule, chauffeur..."
          className="input-field pl-9"
        />
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Documents"
        subtitle="Registre centralisé des pièces administratives (permis, cartes grises, autorisations...)"
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowUpload(true)}
              className="btn-secondary flex items-center gap-2"
            >
              <Upload className="size-4" />
              Importer
            </button>
            <div className="relative" ref={typeSelectorRef}>
              <button
                type="button"
                onClick={() => setShowTypeSelector(!showTypeSelector)}
                className="btn-primary flex w-full items-center gap-2"
                aria-expanded={showTypeSelector}
                aria-haspopup="menu"
              >
                <Plus className="size-4" />
                Nouveau document
              </button>
              {showTypeSelector && (
                <div
                  className="dropdown-menu absolute top-full left-0 z-50 mt-2 w-full"
                  role="menu"
                >
                  {[
                    { type: "chauffeur" as const, label: "Chauffeur" },
                    { type: "proprietaire" as const, label: "Propriétaire" },
                    { type: "vehicule" as const, label: "Véhicule" },
                  ].map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSelectedType(item.type);
                        setShowTypeSelector(false);
                        setModaleDocument(null);
                      }}
                      className="w-full rounded-md px-3 py-2 text-left text-sm text-text-main hover:bg-background"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        }
      />

      {filtre === "historique" ? (
        <section className="card p-0">
          <div className="border-b border-border p-4">{toolbar}</div>
          <DocumentHistoryList
            entries={historiqueTrouve}
            loading={historiqueLoading}
            error={historiqueError}
            onViewDocument={async (documentId) => {
              const document = await api<Document>(documentsRoutes.detail(documentId));
              setViewingDocument(document);
            }}
          />
          {!historiqueLoading && !historiqueError && historique.length === 100 && (
            <div className="flex items-center justify-between border-t border-border p-4">
              <button
                type="button"
                className="btn-ghost"
                disabled={historiquePage === 0}
                onClick={() => {
                  setHistoriquePage((page) => page - 1);
                  setHistoriqueOffset((offset) => Math.max(0, offset - 100));
                }}
              >
                Précédent
              </button>
              <span className="text-sm text-text-muted">Page {historiquePage + 1}</span>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setHistoriquePage((page) => page + 1);
                  setHistoriqueOffset((offset) => offset + 100);
                }}
              >
                Suivant
              </button>
            </div>
          )}
        </section>
      ) : (
        <DataTable
          loading={documents.loading}
          error={documents.error}
          rows={rows}
          columns={columns}
          toolbar={toolbar}
        />
      )}

      {modaleDocument !== undefined && modalTargetType && (
        <DocumentModal
          document={replacementDocument ? null : modaleDocument}
          targetType={modalTargetType}
          initialTargetId={replacementDocument
            ? replacementDocument.chauffeur_id ?? replacementDocument.vehicule_id ?? replacementDocument.proprietaire_id
            : undefined}
          initialTypeId={replacementDocument?.type_document_id}
          lockTarget={Boolean(replacementDocument)}
          replacementSource={replacementDocument ?? undefined}
          onClose={() => {
            setModaleDocument(undefined);
            setReplacementDocument(null);
            setSelectedType(undefined);
          }}
          onSaved={async () => {
            await useDocumentsStore.getState().fetchAll({ force: true });
            setHistoriqueRefreshKey((key) => key + 1);
            setModaleDocument(undefined);
            setReplacementDocument(null);
            setSelectedType(undefined);
          }}
        />
      )}

      {viewingDocument && (
        <DocumentViewer
          document={viewingDocument}
          onClose={() => setViewingDocument(null)}
        />
      )}

      {generatingPdfFor && (
        <PDFGenerator
          document={generatingPdfFor}
          onClose={() => setGeneratingPdfFor(null)}
          onGenerated={() => {
            setGeneratingPdfFor(null);
          }}
        />
      )}

      <Modal
        open={showUpload}
        title="Importer des documents"
        onClose={() => setShowUpload(false)}
        size="lg"
      >
        <DragDropUpload
          onUploadComplete={handleUploadComplete}
          accept={["application/pdf", "image/jpeg", "image/png", "image/webp"]}
          multiple={true}
        />
      </Modal>

      <Modal
        open={documentARejeter !== null}
        title="Rejeter le document"
        onClose={() => {
          if (!moderation.pending) {
            setDocumentARejeter(null);
            setMotifRejet("");
          }
        }}
      >
        <form className="space-y-4" onSubmit={rejeterDocument}>
          <p className="text-sm text-text-muted">
            Indiquez le motif du rejet. Il sera visible avec le document dans l’espace propriétaire.
          </p>
          <label className="label" htmlFor="motif-rejet-document">Motif du rejet *</label>
          <textarea
            id="motif-rejet-document"
            value={motifRejet}
            onChange={(event) => setMotifRejet(event.target.value)}
            maxLength={2000}
            required
            rows={4}
            className="input-field w-full"
          />
          <div className="flex justify-end gap-3">
            <button
              type="button"
              className="btn-ghost"
              disabled={moderation.pending}
              onClick={() => setDocumentARejeter(null)}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn-danger"
              disabled={moderation.pending || !motifRejet.trim()}
            >
              Refuser le document
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer le document"
        message={
          <>
            Voulez-vous vraiment supprimer le document{" "}
            <strong>{deleting?.numero || "sélectionné"}</strong> ? Cette action est irréversible.
          </>
        }
        onConfirm={onDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

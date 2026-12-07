"use client";

import { useState } from "react";
import { X, Download, RotateCcw, RotateCw, ZoomIn, ZoomOut, FileText, History, Printer } from "lucide-react";
import { fichierUrl } from "@/lib/api";
import { documentsRoutes } from "@/lib/apiRoutes";
import type { Document } from "@/types";
import DocumentHistoryList from "@/components/documents/DocumentHistoryList";

interface DocumentViewerProps {
  document: Document | null;
  onClose: () => void;
  onDownload?: (id: number) => void;
}

export default function DocumentViewer({ document, onClose, onDownload }: DocumentViewerProps) {
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(1);
  const [historiqueOuvert, setHistoriqueOuvert] = useState(false);
  const [erreurChargement, setErreurChargement] = useState<{ id: number; message: string } | null>(null);

  const fichiers = document?.chemin_fichier;
  const chemin = typeof fichiers?.chemin === "string"
    ? fichiers.chemin
    : typeof fichiers?.path === "string"
      ? fichiers.path
      : "";
  const urlFournie = typeof fichiers?.url === "string" ? fichiers.url : "";
  const source = chemin
    ? fichierUrl(chemin)
    : urlFournie
      ? /^https?:|^(data|blob):/.test(urlFournie)
        ? urlFournie
        : fichierUrl(urlFournie.replace(/^\/?(storages\/)?/, ""))
      : null;
  const nomFichier = typeof fichiers?.nom_original === "string"
    ? fichiers.nom_original
    : typeof fichiers?.originalName === "string"
      ? fichiers.originalName
      : chemin;
  const mimetype = typeof fichiers?.mimetype === "string" ? fichiers.mimetype : "";
  const estImage = mimetype.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|svg)$/i.test(nomFichier);
  const estPdf = mimetype === "application/pdf" || /\.pdf$/i.test(nomFichier);
  const erreur = document && erreurChargement?.id === document.id
    ? erreurChargement.message
    : null;

  const rotate = (deg: number) => {
    setRotation((prev) => (prev + deg + 360) % 360);
  };

  const zoom = (factor: number) => {
    setScale((prev) => Math.max(0.25, Math.min(3, prev * factor)));
  };

  if (!document) return null;

  const handleDownload = () => {
    if (onDownload) {
      onDownload(document.id);
      return;
    }
    if (!source) return;
    const lien = window.document.createElement("a");
    lien.href = source;
    lien.download = nomFichier || document.numero || `document-${document.id}`;
    lien.target = "_blank";
    lien.rel = "noreferrer";
    lien.click();
  };

  const handlePrint = () => {
    if (!source) return;
    const fenetre = window.open(source, "_blank");
    if (fenetre) {
      fenetre.opener = null;
      fenetre.addEventListener("load", () => fenetre.print(), { once: true });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewer-title"
    >
      <div
        className="relative w-full h-full max-w-5xl max-h-[90vh] bg-surface rounded-lg shadow-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex items-center justify-between p-4 border-b border-border bg-background sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="icon-btn p-2"
              aria-label="Fermer"
            >
              <X className="size-5" />
            </button>
            <div>
              <h2 id="viewer-title" className="font-semibold text-text-main">
                {document.type_document_nom || "Document"}
              </h2>
              <p className="text-sm text-text-muted">
                {document.numero ? `N° ${document.numero}` : "Sans numéro"} · {document.organisme_emetteur || "Émetteur inconnu"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={!source}
              className="icon-btn p-2"
              aria-label="Télécharger"
              title="Télécharger"
            >
              <Download className="size-5" />
            </button>
            <button
              onClick={handlePrint}
              disabled={!source}
              className="icon-btn p-2"
              aria-label="Imprimer"
              title="Imprimer"
            >
              <Printer className="size-5" />
            </button>
            <button
              onClick={() => setHistoriqueOuvert((ouvert) => !ouvert)}
              className={`icon-btn p-2 ${historiqueOuvert ? "text-primary" : ""}`}
              aria-label={historiqueOuvert ? "Masquer l’historique" : "Afficher l’historique"}
              aria-expanded={historiqueOuvert}
              title="Historique du document"
            >
              <History className="size-5" />
            </button>
          </div>
        </header>

        <main className="flex flex-1 flex-col overflow-auto bg-background p-4">
          {historiqueOuvert && (
            <section className="mb-4 max-h-64 overflow-y-auto rounded-[var(--radius-md)] border border-border bg-surface">
              <h3 className="border-b border-border p-3 font-semibold text-text-main">
                Historique du document
              </h3>
              <DocumentHistoryList endpoint={documentsRoutes.historique(document.id)} />
            </section>
          )}
          <div className="flex min-h-0 flex-1 items-center justify-center">
          {!source && (
            <div className="flex flex-col items-center gap-4 p-8 text-center text-danger">
              <FileText className="size-12" />
              <p className="font-medium">Aucun fichier associé à ce document.</p>
            </div>
          )}

          {source && erreur && (
              <div className="flex flex-col items-center gap-4 text-danger p-8 text-center">
                <FileText className="size-12" />
                <p className="font-medium">{erreur}</p>
                <a href={source} target="_blank" rel="noreferrer" className="btn-primary">
                  Ouvrir le fichier
                </a>
              </div>
          )}

          {source && !erreur && estImage && (
              // eslint-disable-next-line @next/next/no-img-element -- image servie par le stockage de l'API
              <img
                src={source}
                alt={document.type_document_nom || nomFichier || "Document"}
                onError={() => setErreurChargement({ id: document.id, message: "Impossible de charger l’image depuis le stockage." })}
                className="max-h-full max-w-full object-contain"
                style={{
                  transform: `scale(${scale}) rotate(${rotation}deg)`,
                  transformOrigin: "center center",
                }}
              />
          )}

          {source && !erreur && estPdf && (
              <iframe
                title={document.type_document_nom || nomFichier || "Document PDF"}
                src={source}
                className="h-full w-full border-0"
                onError={() => setErreurChargement({ id: document.id, message: "Impossible de charger le document PDF depuis le stockage." })}
                style={{
                  transform: `scale(${scale}) rotate(${rotation}deg)`,
                  transformOrigin: "center center",
                }}
              />
          )}

          {source && !erreur && !estImage && !estPdf && (
            <div className="flex flex-col items-center gap-4 text-center text-text-muted">
              <FileText className="size-12" />
              <p>Aperçu non disponible pour ce format.</p>
              <a href={source} target="_blank" rel="noreferrer" className="btn-primary">
                Ouvrir le fichier
              </a>
            </div>
          )}
          </div>
        </main>

        {/* Footer controls */}
        <footer className="flex items-center justify-between p-3 border-t border-border bg-background sticky bottom-0">
          <div className="flex items-center gap-2">
            {estImage && (
              <>
                <button onClick={() => rotate(-90)} className="icon-btn p-2" aria-label="Rotation -90°">
                  <RotateCcw className="size-5" />
                </button>
                <button onClick={() => rotate(90)} className="icon-btn p-2" aria-label="Rotation +90°">
                  <RotateCw className="size-5" />
                </button>
              </>
            )}
            <button
              onClick={() => zoom(0.8)}
              className="icon-btn p-2"
              aria-label="Dézoomer"
              title="Dézoomer"
            >
              <ZoomOut className="size-5" />
            </button>
            <span className="text-sm text-text-main min-w-[4rem] text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => zoom(1.2)}
              className="icon-btn p-2"
              aria-label="Zoomer"
              title="Zoomer"
            >
              <ZoomIn className="size-5" />
            </button>
            <button
              onClick={() => setScale(1)}
              className="icon-btn p-2 ml-1"
              aria-label="Taille réelle"
              title="Taille réelle (100%)"
            >
              <span className="text-xs font-medium">1:1</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-xs text-text-muted">
              <kbd className="px-1.5 py-0.5 bg-background border border-border rounded">Esc</kbd> Fermer
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
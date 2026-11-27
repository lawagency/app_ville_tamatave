"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle,
  Download,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Loader2,
} from "lucide-react";
import Modal from "@/components/Modal";
import { useAuthStore } from "@/stores";
import type { Document } from "@/types";

interface PDFGeneratorProps {
  document: Document | null;
  onClose?: () => void;
  onGenerated?: (pdfUrl: string) => void;
}

interface PDFTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
}

const TEMPLATES: PDFTemplate[] = [
  {
    id: "standard",
    name: "Standard",
    description: "Document officiel avec en-tête mairie",
    icon: <FileText className="size-5" />,
  },
  {
    id: "detailed",
    name: "Détaillé",
    description: "Avec historique et pièces jointes",
    icon: <LayoutGrid className="size-5" />,
  },
  {
    id: "compact",
    name: "Compact",
    description: "Une page, informations essentielles",
    icon: <Layers className="size-5" />,
  },
];

export default function PDFGenerator({ document: doc, onClose, onGenerated }: PDFGeneratorProps) {
  const [selectedTemplate, setSelectedTemplate] = useState("standard");
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);

  const generatePDF = async () => {
    if (!doc) return;

    setIsGenerating(true);
    setProgress(0);
    setError(null);
    setGeneratedUrl(null);

    const progressInterval = setInterval(() => {
      setProgress((p) => Math.min(90, p + 10));
    }, 200);

    try {
      const token = useAuthStore.getState().token;
      const response = await fetch(`/api/documents/${doc.id}/pdf`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ template: selectedTemplate }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Erreur ${response.status}`);
      }

      const result = await response.json();
      setProgress(100);
      setGeneratedUrl(result.data.url);

      if (onGenerated) {
        onGenerated(result.data.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la génération");
      setProgress(0);
    } finally {
      clearInterval(progressInterval);
      setIsGenerating(false);
    }
  };

  const downloadPDF = () => {
    if (generatedUrl) {
      const a = window.document.createElement("a");
      a.href = generatedUrl;
      a.download = `${doc?.numero || "document"}-${selectedTemplate}.pdf`;
      a.click();
    }
  };

  const handleClose = () => {
    if (onClose) onClose();
  };

  const TemplateCard = ({ template }: { template: PDFTemplate }) => (
    <button
      type="button"
      onClick={() => setSelectedTemplate(template.id)}
      className={`
        relative w-full p-4 rounded-lg border-2 transition-all cursor-pointer
        ${selectedTemplate === template.id
          ? "border-primary bg-primary/5"
          : "border-border hover:border-primary/50"}
      `}
      aria-pressed={selectedTemplate === template.id}
    >
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-surface border border-border">
          {template.icon}
        </div>
        <div className="flex-1 text-left">
          <p className="font-medium text-text-main">{template.name}</p>
          <p className="text-sm text-text-muted">{template.description}</p>
        </div>
        {selectedTemplate === template.id && (
          <CheckCircle className="size-5 text-primary" />
        )}
      </div>
    </button>
  );

  if (!doc) return null;

  return (
    <Modal open={Boolean(doc)} title="Générer un PDF" onClose={handleClose} size="lg">
      <div className="space-y-6">
        <p className="text-sm text-text-muted">
          {doc.type_document_nom || "Document"} · {doc.numero || "Sans numéro"}
        </p>

        {/* Template Selection */}
        <section>
          <h3 className="text-sm font-semibold text-text-main mb-3">Choisir un modèle</h3>
          <div className="space-y-2">
            {TEMPLATES.map((template) => (
              <TemplateCard key={template.id} template={template} />
            ))}
          </div>
        </section>

        {/* Options */}
        <section className="border-t border-border pt-4">
          <h3 className="text-sm font-semibold text-text-main mb-3">Options</h3>
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="size-4 accent-primary" />
              <span className="text-sm text-text-main">Inclure l&apos;en-tête officiel de la mairie</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="size-4 accent-primary" />
              <span className="text-sm text-text-main">Ajouter un filigrane &quot;COPIE&quot;</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="size-4 accent-primary" />
              <span className="text-sm text-text-main">Inclure l&apos;historique des modifications</span>
            </label>
          </div>
        </section>

        {/* Preview info */}
        <section className="bg-background rounded-lg p-4 border border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <ImageIcon className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-medium text-text-main">Aperçu du document</p>
              <p className="text-sm text-text-muted">
                Le PDF sera généré avec les informations du document : type, numéro, émetteur, dates, statut et entités rattachées.
              </p>
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="bg-danger/10 border border-danger/30 text-danger rounded-lg p-3 flex items-center gap-2">
            <AlertCircle className="size-5 flex-shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Generation Progress */}
        {isGenerating && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-main">Génération en cours...</span>
              <span className="font-medium text-primary">{progress}%</span>
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-text-muted text-center">
              {progress < 30 ? "Préparation du template..." : progress < 60 ? "Rendu du contenu..." : "Finalisation du PDF..."}
            </p>
          </div>
        )}

        {/* Success */}
        {generatedUrl && !isGenerating && (
          <div className="bg-secondary/10 border border-secondary/30 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-secondary text-white">
                <CheckCircle className="size-5" />
              </div>
              <div>
                <p className="font-medium text-text-main">PDF généré avec succès</p>
                <p className="text-sm text-text-muted">Prêt à être téléchargé ou imprimé</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={downloadPDF}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                <Download className="size-4" />
                Télécharger le PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  window.open(generatedUrl, "_blank");
                }}
                className="btn-secondary flex-1 flex items-center justify-center gap-2"
              >
                <FileText className="size-4" />
                Ouvrir dans un nouvel onglet
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        {!isGenerating && !generatedUrl && (
          <div className="flex gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={handleClose}
              className="btn-ghost flex-1"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={generatePDF}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              <Loader2 className="size-4" />
              Générer le PDF
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
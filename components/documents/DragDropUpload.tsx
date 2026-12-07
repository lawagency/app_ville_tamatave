"use client";

import { useState, useCallback, useEffect, useRef, DragEvent } from "react";
import { Upload, FileText, X, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { documentsRoutes } from "@/lib/apiRoutes";

interface DragDropUploadProps {
  onUploadComplete?: (file: UploadedFile) => void;
  accept?: string[];
  multiple?: boolean;
  autoUpload?: boolean;
  entityType?: "chauffeur" | "vehicule" | "proprietaire";
  entityId?: string;
  uploadEndpoint?: string;
  onFileSelected?: (file: File) => void;
  onFileRemoved?: (file: File) => void;
}

export interface UploadedFile {
  path: string;
  url: string;
  originalName: string;
  size?: number;
  mimetype?: string;
}

interface UploadProgress {
  file: File;
  progress: number;
  status: "pending" | "uploading" | "completed" | "error";
  error?: string;
  result?: UploadedFile;
}

const DEFAULT_ACCEPT = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export default function DragDropUpload({
  onUploadComplete,
  accept = DEFAULT_ACCEPT,
  multiple = false,
  autoUpload = false,
  entityType,
  entityId,
  uploadEndpoint = documentsRoutes.upload,
  onFileSelected,
  onFileRemoved,
}: DragDropUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = useCallback((file: File): string | null => {
    if (!accept.some((type) => file.type === type || (type.endsWith("/*") && file.type.startsWith(type.slice(0, -1))))) {
      return `Type de fichier non autorisé. Types acceptés: ${accept.join(", ")}`;
    }
    return null;
  }, [accept]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const newUploads: UploadProgress[] = Array.from(files).map((file) => {
      const error = validateFile(file);
      return {
        file,
        progress: 0,
        status: error ? "error" : "pending",
        error: error ?? undefined,
      };
    });
    setUploads((prev) => multiple ? [...prev, ...newUploads] : newUploads.slice(0, 1));
    const selectedFile = newUploads[0]?.file;
    if (selectedFile) onFileSelected?.(selectedFile);
  }, [multiple, onFileSelected, validateFile]);

  const removeUpload = useCallback((index: number) => {
    const removed = uploads[index];
    if (removed) onFileRemoved?.(removed.file);
    setUploads((prev) => prev.filter((_, i) => i !== index));
  }, [onFileRemoved, uploads]);

  const clearCompleted = useCallback(() => {
    setUploads((prev) => prev.filter((u) => u.status !== "completed"));
  }, []);

  const uploadFile = useCallback(async (upload: UploadProgress, index: number) => {
    if (upload.status === "error" || upload.status === "completed") return;

    setUploads((prev) =>
      prev.map((u, i) => (i === index ? { ...u, status: "uploading", progress: 0 } : u))
    );

    try {
      const formData = new FormData();
      formData.append("file", upload.file);
      if (entityType && entityId) {
        formData.append("entityType", entityType);
        formData.append("entityId", entityId);
      }
      const response = await api<{ success: boolean; data: UploadedFile }>(
        uploadEndpoint,
        "POST",
        formData,
      );
      if (!response.data?.path) {
        throw new Error("La réponse du serveur ne contient pas le chemin du fichier.");
      }

      setUploads((prev) =>
        prev.map((u, i) =>
          i === index
            ? { ...u, status: "completed", progress: 100, result: response.data }
            : u
        )
      );

      if (onUploadComplete) {
        onUploadComplete(response.data);
      }
    } catch (err) {
      setUploads((prev) =>
        prev.map((u, i) =>
          i === index
            ? { ...u, status: "error", error: err instanceof Error ? err.message : "Erreur inconnue" }
            : u
        )
      );
    }
  }, [entityId, entityType, onUploadComplete, uploadEndpoint]);

  const uploadAll = useCallback(async () => {
    const pendingUploads = uploads.filter((u) => u.status === "pending");
    if (pendingUploads.length === 0) return;

    setIsUploading(true);
    for (let i = 0; i < uploads.length; i++) {
      if (uploads[i].status === "pending") {
        await uploadFile(uploads[i], i);
      }
    }
    setIsUploading(false);
  }, [uploads, uploadFile]);

  useEffect(() => {
    if (autoUpload && !isUploading && uploads.some((upload) => upload.status === "pending")) {
      void uploadAll();
    }
  }, [autoUpload, isUploading, uploadAll, uploads]);

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files.length > 0) {
      if (!multiple && e.dataTransfer.files.length > 1) {
        alert("Un seul fichier à la fois");
        return;
      }
      addFiles(e.dataTransfer.files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      if (!multiple && e.target.files.length > 1) {
        alert("Un seul fichier à la fois");
        e.target.value = "";
        return;
      }
      addFiles(e.target.files);
      e.target.value = "";
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const getStatusIcon = (status: UploadProgress["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="size-5 text-secondary" />;
      case "error":
        return <AlertCircle className="size-5 text-danger" />;
      case "uploading":
        return <Loader2 className="size-5 text-primary animate-spin" />;
      default:
        return <FileText className="size-5 text-text-muted" />;
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const hasPending = uploads.some((u) => u.status === "pending");
  const hasErrors = uploads.some((u) => u.status === "error");

  return (
    <div className="space-y-2">
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`space-y-2 rounded-[var(--radius-md)] border border-border bg-surface p-3 ${
          isDragActive ? "border-primary bg-primary/5" : ""
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept.join(",")}
          multiple={multiple}
          onChange={handleFileSelect}
          className="sr-only"
          aria-label={multiple ? "Sélectionner des fichiers" : "Sélectionner un fichier"}
        />

        <div className="flex min-w-0 items-center gap-3">
          <Upload className="size-4 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-sm text-text-muted">
            {isDragActive
              ? "Déposez le fichier ici"
              : uploads.length
                ? `${uploads.length} fichier${uploads.length > 1 ? "s" : ""} sélectionné${uploads.length > 1 ? "s" : ""}`
                : `${accept.includes("application/pdf") ? "PDF ou image" : "Image"} · Glissez-déposez ou choisissez un fichier`}
          </p>
          <button
            type="button"
            onClick={openFileDialog}
            disabled={isUploading}
            className="btn-ghost shrink-0 px-3 py-1.5 text-sm"
          >
            {uploads.length ? (multiple ? "Ajouter" : "Changer") : "Choisir un fichier"}
          </button>
          {hasPending && (
            <button
              type="button"
              onClick={uploadAll}
              disabled={isUploading}
              className="btn-primary shrink-0 px-3 py-1.5 text-sm"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-1 size-4 animate-spin" />
                  Envoi...
                </>
              ) : (
                multiple ? "Tout envoyer" : "Envoyer"
              )}
            </button>
          )}
        </div>

        {uploads.length > 0 && (
          <ul className="divide-y divide-border">
            {uploads.map((upload, index) => (
              <li
                key={index}
                className="flex min-w-0 items-center gap-3 py-2"
              >
                <span className="shrink-0">{getStatusIcon(upload.status)}</span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-text-main" title={upload.file.name}>
                    {upload.file.name}
                  </p>
                  <p className="text-xs text-text-muted">
                    {upload.status === "uploading"
                      ? "Envoi en cours..."
                      : upload.status === "completed"
                        ? "Fichier envoyé"
                        : upload.status === "error"
                          ? upload.error
                          : formatSize(upload.file.size)}
                  </p>

                  {upload.status === "uploading" && (
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${upload.progress}%` }}
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeUpload(index)}
                  disabled={upload.status === "uploading"}
                  className="shrink-0 rounded-[var(--radius-sm)] p-2 text-text-muted transition-colors hover:text-danger disabled:opacity-50"
                  aria-label={`Supprimer ${upload.file.name}`}
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

      {hasErrors && (
        <button
          type="button"
          onClick={clearCompleted}
          className="btn-ghost px-2 py-1 text-sm text-danger"
        >
          Nettoyer
        </button>
      )}
      </div>
    </div>
  );
}
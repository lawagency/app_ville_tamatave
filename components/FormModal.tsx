"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import { useUiStore } from "@/stores";
import LoadingButton from "./LoadingButton";

type FormModalProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  pending?: boolean;
  /** Change la clé pour réinitialiser les champs (création / autre fiche). */
  formKey?: string | number;
  /** `sm` : une colonne, `md` : deux colonnes, `lg` : contenu large (grille de permissions…). */
  size?: "sm" | "md" | "lg";
  /** `ecran` : pages sans menu latéral (plateforme propriétaire). */
  centrage?: "contenu" | "ecran";
  /** Désactive la validation native pour afficher les erreurs sous chaque champ. */
  noValidate?: boolean;
  /**
   * `contenu` : toute la zone centrale défile.
   * `zones` : le contenu gère son propre défilement (en-tête et pied restent fixes).
   */
  defilement?: "contenu" | "zones";
  children: ReactNode;
};

const LARGEURS = { sm: "sm:max-w-lg", md: "sm:max-w-2xl", lg: "sm:max-w-4xl" };

/**
 * Formulaire de création / modification, utilisé partout : modale centrée sur la zone
 * de contenu, en-tête, sections, boutons fixés en bas.
 */
export default function FormModal({
  open,
  title,
  subtitle,
  onClose,
  onSubmit,
  submitLabel,
  pending,
  formKey,
  size = "md",
  centrage = "contenu",
  noValidate,
  defilement = "contenu",
  children,
}: FormModalProps) {
  const modaleRef = useRef<HTMLDivElement>(null);
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, pending, onClose]);

  // Une seule barre de défilement : la page ne défile plus derrière la modale
  useEffect(() => {
    if (!open) return;
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modaleRef.current
      ?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea")
      ?.focus();
    return () => {
      document.body.style.overflow = avant;
    };
  }, [open]);

  return (
    <>
      <div
        onClick={pending ? undefined : onClose}
        className={`fixed inset-0 z-40 bg-slate-950/30 transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Mobile : plein écran. À partir de sm : centrée sur la zone à droite du menu latéral */}
      <div
        className={`pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 ${
          centrage === "ecran" ? "" : sidebarCollapsed ? "lg:left-20" : "lg:left-60"
        }`}
      >
        <div
          ref={modaleRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`flex w-full flex-col bg-surface shadow-2xl transition-all duration-200 ${
            defilement === "zones"
              ? "max-h-[calc(100dvh-2rem)] max-w-full overflow-hidden rounded-none sm:rounded-[var(--radius-lg)]"
              : "h-[100dvh] max-h-none max-w-none rounded-none sm:h-auto sm:max-h-[90vh] sm:rounded-[var(--radius-lg)]"
          } ${LARGEURS[size]} ${
            open ? "pointer-events-auto scale-100 opacity-100" : "scale-95 opacity-0"
          }`}
        >
          {open && (
            <form
              key={formKey}
              onSubmit={onSubmit}
              noValidate={noValidate}
              className="flex min-h-0 flex-1 flex-col"
            >
              <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-3 sm:gap-4 sm:px-6 sm:py-5">
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-bold text-primary">{title}</h2>
                  {subtitle && (
                    <p className="mt-0.5 break-words text-sm text-text-muted">{subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={pending}
                  className="icon-btn -mr-2 shrink-0"
                  aria-label="Fermer"
                >
                  <X className="size-5" />
                </button>
              </header>

              {defilement === "zones" ? (
                <div className="min-h-0 flex-1 space-y-6 overflow-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                  {children}
                </div>
              ) : (
                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                  {children}
                </div>
              )}

              <footer className="grid shrink-0 grid-cols-2 gap-3 border-t border-border bg-background px-4 py-3 sm:flex sm:justify-end sm:rounded-b-[var(--radius-lg)] sm:px-6 sm:py-4">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={pending}
                  className="btn-ghost w-full sm:w-auto"
                >
                  Annuler
                </button>
                <LoadingButton
                  type="submit"
                  loading={pending}
                  className="btn-primary w-full sm:w-auto"
                >
                  {submitLabel}
                </LoadingButton>
              </footer>
            </form>
          )}
        </div>
      </div>
    </>
  );
}

type FormSectionProps = {
  title: string;
  icon?: LucideIcon;
  /** Nombre de colonnes de la grille de champs. */
  columns?: 1 | 2 | 3;
  children: ReactNode;
};

const GRILLES = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" };

/** Groupe de champs avec titre, utilisé dans tous les formulaires. */
export function FormSection({ title, icon: Icon, columns = 2, children }: FormSectionProps) {
  return (
    <fieldset>
      <legend className="card-title mb-4 flex items-center gap-2">
        {Icon && <Icon className="size-4 text-primary" />}
        {title}
      </legend>
      <div className={`grid gap-4 ${GRILLES[columns]}`}>{children}</div>
    </fieldset>
  );
}

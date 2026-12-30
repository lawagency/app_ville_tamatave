"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Pagination from "@/components/table/Pagination";

/**
 * Pagination des ventes : réutilise le composant Pagination du projet sur PC,
 * et une version compacte « Précédent / Page X sur Y / Suivant » sur mobile.
 */
export default function PaginationVentes({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex justify-center">
      <div className="hidden sm:block">
        <Pagination page={page} pageCount={pageCount} onChange={onChange} />
      </div>
      <div className="flex w-full items-center justify-between gap-2 sm:hidden">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className="btn-secondary inline-flex min-h-9 items-center gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="size-4 shrink-0" />
          Précédent
        </button>
        <span className="min-w-0 whitespace-nowrap text-xs font-medium text-text-muted">
          Page {page} sur {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page === pageCount}
          className="btn-secondary inline-flex min-h-9 items-center gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suivant
          <ChevronRight className="size-4 shrink-0" />
        </button>
      </div>
    </nav>
  );
}

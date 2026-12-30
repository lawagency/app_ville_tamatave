"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";

export type OptionSelect = {
  value: string;
  label: string;
  /** Regroupement affiché en petit au-dessus des options (facultatif). */
  groupe?: string;
};

type Position = { left: number; width: number; maxHeight: number } & (
  | { top: number }
  | { bottom: number }
);

const LARGEUR_MIN = 240;
const HAUTEUR_MAX = 280;
const MARGE = 8;

function normaliser(texte: string) {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Liste déroulante avec recherche en tapant. La valeur part dans un champ caché
 * portant `name`, comme un select natif.
 */
export default function SelectSearchable({
  name,
  options,
  defaultValue,
  placeholder = "Choisir…",
  disabled,
  ariaLabel,
  onChange,
}: {
  name: string;
  options: OptionSelect[];
  defaultValue?: string | number | null;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  onChange?: (value: string) => void;
}) {
  const [valeur, setValeur] = useState(defaultValue != null ? String(defaultValue) : "");
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [position, setPosition] = useState<Position | null>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const champRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const fermer = () => setOuvert(false);
    window.addEventListener("resize", fermer);
    window.addEventListener("scroll", fermer, true);
    return () => {
      window.removeEventListener("resize", fermer);
      window.removeEventListener("scroll", fermer, true);
    };
  }, [ouvert]);

  useEffect(() => {
    if (!ouvert) return;
    const t = window.setTimeout(() => champRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [ouvert]);

  const choix = options.find((o) => o.value === valeur);
  const filtrees = useMemo(() => {
    const q = normaliser(recherche);
    if (!q) return options;
    return options.filter((o) => normaliser(o.label).includes(q));
  }, [options, recherche]);

  function basculer() {
    if (ouvert) return setOuvert(false);
    const rect = boutonRef.current!.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, LARGEUR_MIN), window.innerWidth - MARGE * 2);
    const left = Math.min(Math.max(MARGE, rect.left), window.innerWidth - width - MARGE);
    const dessous = window.innerHeight - rect.bottom - MARGE;
    const dessus = rect.top - MARGE;
    const versHaut = dessous < 180 && dessus > dessous;
    const espace = versHaut ? dessus : dessous;
    setRecherche("");
    setPosition({
      left,
      width,
      maxHeight: Math.min(HAUTEUR_MAX, Math.max(140, espace)),
      ...(versHaut
        ? { bottom: window.innerHeight - rect.top + 4 }
        : { top: rect.bottom + 4 }),
    });
    setOuvert(true);
  }

  function choisir(v: string) {
    setValeur(v);
    onChange?.(v);
    setOuvert(false);
    boutonRef.current?.focus();
  }

  let dernierGroupe: string | undefined;

  return (
    <div className="relative">
      <input type="hidden" name={name} value={valeur} />
      <button
        ref={boutonRef}
        type="button"
        onClick={basculer}
        onKeyDown={(e) => {
          if (e.key === "Escape" && ouvert) e.stopPropagation();
        }}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        className={`input-field flex items-center gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50 ${
          ouvert ? "ring-2 ring-primary" : ""
        }`}
      >
        <span className={`min-w-0 flex-1 truncate ${choix ? "" : "text-text-muted"}`}>
          {choix ? choix.label : placeholder}
        </span>
        <ChevronDown className="size-4 shrink-0 text-text-muted" />
      </button>

      {ouvert &&
        position &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[60]" onClick={() => setOuvert(false)} />
            <div
              role="listbox"
              aria-label={ariaLabel}
              style={position}
              className="fixed z-[61] flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface shadow-lg"
            >
              <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
                <Search className="size-4 shrink-0 text-text-muted" />
                <input
                  ref={champRef}
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      setOuvert(false);
                      boutonRef.current?.focus();
                    }
                  }}
                  placeholder="Rechercher…"
                  aria-label="Rechercher dans la liste"
                  className="min-w-0 flex-1 bg-transparent text-sm text-text-main outline-none placeholder:text-text-muted"
                />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-1">
                {filtrees.length === 0 ? (
                  <p className="px-2 py-2 text-sm text-text-muted">Aucun résultat</p>
                ) : (
                  filtrees.map((o) => {
                    const entete = o.groupe && o.groupe !== dernierGroupe;
                    if (o.groupe) dernierGroupe = o.groupe;
                    const actif = o.value === valeur;
                    return (
                      <Fragment key={o.value}>
                        {entete && (
                          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                            {o.groupe}
                          </p>
                        )}
                        <button
                          type="button"
                          role="option"
                          aria-selected={actif}
                          onClick={() => choisir(o.value)}
                          className={`flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm transition-colors ${
                            actif
                              ? "bg-primary/10 font-semibold text-primary"
                              : "text-text-main hover:bg-background"
                          }`}
                        >
                          <span className="min-w-0 flex-1 break-words">{o.label}</span>
                          {actif && <Check className="size-4 shrink-0 text-primary" />}
                        </button>
                      </Fragment>
                    );
                  })
                )}
              </div>
            </div>
          </>,
          document.body,
        )}
    </div>
  );
}

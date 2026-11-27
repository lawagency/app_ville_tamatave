"use client";

import { useState, useEffect } from "react";
import { X, ShieldCheck } from "lucide-react";
import ControleRapideForm from "./ControleRapideForm";
import { useAuthStore } from "@/stores";
import type { Controle } from "@/types";

type Props = {
  open: boolean;
  onClose: () => void;
  typeControle: Controle["type_controle"];
  vehiculeId?: number;
  chauffeurId?: number;
  proprietaireId?: number;
  referenceCode?: string;
};

export default function ControleModal({
  open,
  onClose,
  typeControle,
  vehiculeId,
  chauffeurId,
  proprietaireId,
  referenceCode,
}: Props) {
  const [pending, setPending] = useState(false);
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);

  // Ne pas rendre si pas ouvert
  if (!open) return null;

  // Vérifier si l'utilisateur est agent
  const estAgent = Boolean(
    user &&
      token &&
      user.role !== "proprietaire" &&
      user.role !== "chauffeur" &&
      (user.role === "agent_police" || user.role === "super_admin")
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
      <div onClick={() => {}} className="relative w-full max-w-lg bg-surface rounded-lg shadow-xl overflow-hidden">
        {/* En-tête */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-6 text-primary" />
            <h2 className="text-lg font-bold text-text-main">Nouveau contrôle</h2>
          </div>
          <button
            onClick={onClose}
            className="icon-btn"
            aria-label="Fermer"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Contenu */}
        <div className="p-5">
          {estAgent ? (
            // Agent connecté : formulaire direct
            <ControleRapideForm
              typeControle={typeControle}
              vehiculeId={vehiculeId}
              chauffeurId={chauffeurId}
              proprietaireId={proprietaireId}
              referenceCode={referenceCode}
              onSuccess={() => {
                onClose();
              }}
            />
          ) : (
            // Public non connecté : message de redirection
            <div className="text-center py-8">
              <ShieldCheck className="mx-auto size-12 text-primary/50 mb-4" />
              <h3 className="text-lg font-semibold text-text-main mb-2">
                Connexion requise
              </h3>
              <p className="text-text-muted mb-6">
                Pour effectuer un contrôle, vous devez être connecté en tant qu&apos;agent de
                la mairie.
              </p>
              <div className="space-y-3">
                <a
                  href={`/login?mode=agent&next=${encodeURIComponent(
                    `/recherche?controle=1&type=${typeControle}${
                      vehiculeId
                        ? `&vehicule_id=${vehiculeId}`
                        : chauffeurId
                        ? `&chauffeur_id=${chauffeurId}`
                        : `&proprietaire_id=${proprietaireId}`
                    }${referenceCode ? `&ref=${referenceCode}` : ""}`
                  )}`}
                  className="btn-primary w-full inline-flex items-center justify-center gap-2"
                  onClick={() => onClose()}
                >
                  Se connecter en tant qu&apos;agent
                </a>
                <button
                  onClick={onClose}
                  className="btn-ghost w-full"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
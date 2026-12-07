"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { ConfirmDialog } from "@/components/Modal";
import { FilterTabs } from "@/components/ui";
import VentesTable from "@/components/ventes-vehicules/VentesTable";
import { api } from "@/lib/api";
import { peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import {
  chargerVentes,
  idVendeurVente,
  nomVehiculeVente,
  statutVente,
} from "@/lib/ventesVehicules";
import { ventesVehiculesRoutes } from "@/lib/apiRoutes";
import { useAuthStore, useProprietairesStore, useVehiculesStore } from "@/stores";
import type { VenteVehicule } from "@/types";

type Filtre = "en_vente" | "demandes" | "historique";

export default function VentesAdminPanel() {
  const user = useAuthStore((s) => s.user);
  const voitProprietaires = peutVoir(user, "proprietaires");
  const voitVehicules = peutVoir(user, "vehicules");
  const peutValider =
    user?.role === "super_admin" || user?.permissions?.ventes_vehicules?.valider === true;
  const proprietaires = useProprietairesStore();
  const vehicules = useVehiculesStore();
  const [rows, setRows] = useState<VenteVehicule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [filtre, setFiltre] = useState<Filtre>("en_vente");
  const [decision, setDecision] = useState<{
    vente: VenteVehicule;
    statut: "validee" | "rejetee";
  } | null>(null);
  const moderation = useAction();

  const charger = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setRows(await chargerVentes(ventesVehiculesRoutes.list));
    } catch (e) {
      setRows([]);
      setError(e instanceof Error ? e.message : "Impossible de charger les ventes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(charger);
  }, [charger]);

  useEffect(() => {
    if (voitProprietaires) {
      void useProprietairesStore.getState().fetchAll({ force: true });
    }
    if (voitVehicules) {
      void useVehiculesStore.getState().fetchAll({ force: true });
    }
  }, [voitProprietaires, voitVehicules]);

  const statutDeFiltre = (vente: VenteVehicule) => statutVente(vente);
  const visibles = rows.filter((vente) => {
    const statut = statutDeFiltre(vente);
    if (filtre === "en_vente") return statut === "en_vente";
    if (filtre === "demandes") return statut === "en_attente";
    return ["validee", "rejetee", "annulee"].includes(statut ?? "");
  });
  const compte = (valeur: Filtre) =>
    rows.filter((vente) => {
      const statut = statutDeFiltre(vente);
      if (valeur === "en_vente") return statut === "en_vente";
      if (valeur === "demandes") return statut === "en_attente";
      return ["validee", "rejetee", "annulee"].includes(statut ?? "");
    }).length;

  async function validerOuRejeter() {
    if (!decision) return;
    const { vente, statut } = decision;
    const ok = await moderation.run(
      async () => {
        await api(ventesVehiculesRoutes.valider(vente.id), "PATCH", {
          statut_validation: statut,
        });
        await Promise.all([charger(), useVehiculesStore.getState().fetchAll({ force: true })]);
      },
      statut === "validee" ? "Vente validée" : "Vente rejetée",
    );
    if (ok) setDecision(null);
  }

  return (
    <div className="space-y-4">
      <FilterTabs
        value={filtre}
        onChange={setFiltre}
        tabs={[
          {
            key: "en_vente",
            label: "Annonces en vente",
            count: compte("en_vente"),
            tone: "primary",
          },
          {
            key: "demandes",
            label: "Demandes d’achat",
            count: compte("demandes"),
            tone: "warning",
          },
          {
            key: "historique",
            label: "Historique",
            count: compte("historique"),
            tone: "muted",
          },
        ]}
      />
      {error && <p className="alert-error">{error}</p>}
      <VentesTable
        rows={visibles}
        loading={loading}
        vendeur={(vente) => {
          const vendeurId = idVendeurVente(vente);
          const proprietaire = proprietaires.items.find(
            (item) => item.id === vendeurId,
          );
          const vehicule = vehicules.items.find((item) => item.id === vente.vehicule_id);
          const proprietaireActuelEstVendeur =
            statutVente(vente) !== "validee" &&
            (!vendeurId || vehicule?.proprietaire_actuel_id === vendeurId);
          const nom =
            vente.vendeur_nom ??
            vente.proprietaire_vendeur_nom ??
            vente.ancien_proprietaire_nom ??
            (proprietaire ? `${proprietaire.prenom} ${proprietaire.nom}` : null) ??
            (proprietaireActuelEstVendeur ? vehicule?.proprietaire_nom : null);
          const identifiant =
            vente.vendeur_identifiant ??
            vente.ancien_proprietaire_identifiant ??
            proprietaire?.identifiant ??
            (proprietaireActuelEstVendeur ? vehicule?.proprietaire_identifiant : null);
          if (!nom) {
            return vendeurId ? `Propriétaire #${vendeurId}` : "—";
          }
          const contenu = (
            <>
              <p className="font-medium">{nom}</p>
              {identifiant && <p className="text-xs text-text-muted">{identifiant}</p>}
            </>
          );
          return vendeurId ? (
            <Link
              href={`/admin/proprietaires/${vendeurId}`}
              onClick={(event) => event.stopPropagation()}
              className="block hover:text-primary hover:underline"
            >
              {contenu}
            </Link>
          ) : (
            contenu
          );
        }}
        actions={(vente) =>
          filtre === "demandes" && statutVente(vente) === "en_attente" ? (
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setDecision({ vente, statut: "validee" })}
                disabled={!peutValider || moderation.pending}
                className="btn-secondary inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="size-4" />
                Valider
              </button>
              <button
                type="button"
                onClick={() => setDecision({ vente, statut: "rejetee" })}
                disabled={!peutValider || moderation.pending}
                className="btn-danger inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="size-4" />
                Rejeter
              </button>
            </div>
          ) : null
        }
      />
      {!loading && visibles.length === 0 && !error && (
        <p className="text-sm text-text-muted">
          {filtre === "en_vente"
            ? "Aucune annonce n’est actuellement en vente."
            : filtre === "demandes"
              ? "Aucune demande d’achat n’attend la mairie."
              : "Aucune vente terminée dans l’historique."}
        </p>
      )}
      <ConfirmDialog
        open={decision !== null}
        title={decision?.statut === "validee" ? "Valider la demande d’achat" : "Rejeter la demande"}
        message={
          <>
            {decision?.statut === "validee"
              ? "Le véhicule sera transféré au nouvel acheteur."
              : "Le véhicule restera au nom du vendeur."}{" "}
            <strong>{decision ? nomVehiculeVente(decision.vente) : ""}</strong>
          </>
        }
        confirmLabel={decision?.statut === "validee" ? "Valider" : "Rejeter"}
        onConfirm={validerOuRejeter}
        onClose={() => setDecision(null)}
      />
    </div>
  );
}

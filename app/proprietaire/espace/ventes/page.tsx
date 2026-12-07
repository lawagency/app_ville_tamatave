"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { ConfirmDialog } from "@/components/Modal";
import { FilterTabs, PageHeader } from "@/components/ui";
import VentesTable from "@/components/ventes-vehicules/VentesTable";
import { api } from "@/lib/api";
import { peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import { chargerVentes, nomVehiculeVente, statutVente } from "@/lib/ventesVehicules";
import { ventesVehiculesRoutes } from "@/lib/apiRoutes";
import { useAuthStore } from "@/stores";
import type { VenteVehicule } from "@/types";

type Onglet = "marche" | "ventes" | "achats";

const ONGLETS: { key: Onglet; label: string; path: string }[] = [
  { key: "marche", label: "Véhicules en vente", path: `${ventesVehiculesRoutes.list}?statut=en_vente` },
  { key: "ventes", label: "Mes ventes", path: ventesVehiculesRoutes.mesVentes },
  { key: "achats", label: "Mes demandes d’achat", path: ventesVehiculesRoutes.mesAchats },
];

export default function VentesProprietairePage() {
  const user = useAuthStore((s) => s.user);
  const voit = peutVoir(user, "mes_ventes");
  const peutAccepter =
    user?.role === "super_admin" || user?.permissions?.mes_ventes?.modifier === true;
  const peutAnnuler = peutAccepter;
  const [onglet, setOnglet] = useState<Onglet>("marche");
  const [rows, setRows] = useState<VenteVehicule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [venteAAnnuler, setVenteAAnnuler] = useState<VenteVehicule | null>(null);
  const demande = useRef(0);
  const action = useAction();
  const annulation = useAction();

  const charger = useCallback(async () => {
    const identifiantDemande = ++demande.current;
    setLoading(true);
    setError(undefined);
    setRows([]);
    try {
      const ongletCourant = ONGLETS.find((item) => item.key === onglet);
      if (!ongletCourant) return;
      const ventes = await chargerVentes(ongletCourant.path);
      if (onglet === "marche") {
        const mesVentes = await chargerVentes(ventesVehiculesRoutes.mesVentes);
        const idsPropres = new Set(mesVentes.map((vente) => vente.id));
        if (identifiantDemande === demande.current) {
          setRows(
            ventes.filter(
              (vente) =>
                !idsPropres.has(vente.id) &&
                (!statutVente(vente) || statutVente(vente) === "en_vente"),
            ),
          );
        }
      } else {
        if (identifiantDemande === demande.current) setRows(ventes);
      }
    } catch (e) {
      if (identifiantDemande === demande.current) {
        setError(e instanceof Error ? e.message : "Impossible de charger les ventes de véhicules.");
        setRows([]);
      }
    } finally {
      if (identifiantDemande === demande.current) setLoading(false);
    }
  }, [onglet]);

  useEffect(() => {
    if (voit) void Promise.resolve().then(charger);
  }, [voit, charger]);

  async function accepter(vente: VenteVehicule) {
    const ok = await action.run(async () => {
      await api(ventesVehiculesRoutes.accepter(vente.id), "POST");
      setOnglet("achats");
    }, "Demande d'achat transmise à la mairie");
    return ok;
  }

  async function annulerVente() {
    if (!venteAAnnuler) return;
    const ok = await annulation.run(async () => {
      await api(ventesVehiculesRoutes.annuler(venteAAnnuler.id), "POST");
      await charger();
    }, "Vente annulée");
    if (ok) setVenteAAnnuler(null);
  }

  if (!voit) {
    return (
      <p className="alert-info">
        L&apos;accès aux ventes de véhicules n&apos;est pas ouvert pour votre compte.
      </p>
    );
  }

  const ventesActives = rows.filter((vente) =>
    ["en_vente", "en_attente"].includes(statutVente(vente) ?? ""),
  );

  return (
    <>
      <PageHeader
        title="Ventes de véhicules"
        subtitle="Consultez les annonces et suivez vos ventes et achats."
      />
      <div className="mb-4">
        <FilterTabs
          value={onglet}
          onChange={setOnglet}
          tabs={ONGLETS.map(({ key, label }) => ({
            key,
            label,
            count: key === onglet ? rows.length : undefined,
            tone: key === onglet ? "primary" : "muted",
          }))}
        />
      </div>
      {onglet === "marche" && (
        <p className="alert-info mb-4">
          Pour acheter, choisissez une annonce puis cliquez sur « Demander l&apos;achat ». Votre
          demande passe en attente de validation par la mairie. Le véhicule reste au vendeur tant
          que la mairie n&apos;a pas validé la vente.
        </p>
      )}
      {onglet === "achats" && (
        <p className="alert-info mb-4">
          Vos demandes d&apos;achat apparaissent ici. Elles restent en attente jusqu&apos;à la
          décision de la mairie; le véhicule ne vous appartient qu&apos;après validation.
        </p>
      )}
      {error && <p className="alert-error mb-4">{error}</p>}
      <VentesTable
        rows={rows}
        loading={loading}
        error={undefined}
        statutParDefaut={onglet === "marche" ? "en_vente" : undefined}
        actions={(vente) =>
          onglet === "marche" && (!statutVente(vente) || statutVente(vente) === "en_vente") ? (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => void accepter(vente)}
                disabled={!peutAccepter || action.pending}
                title={
                  !peutAccepter ? "La permission de modifier les ventes est nécessaire." : undefined
                }
                className="btn-primary inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="size-4" />
                Demander l&apos;achat
              </button>
              {!peutAccepter && (
                <p className="max-w-40 text-xs text-text-muted">
                  Permission de demande d&apos;achat manquante.
                </p>
              )}
            </div>
          ) : onglet === "ventes" && ventesActives.includes(vente) ? (
            <button
              type="button"
              onClick={() => setVenteAAnnuler(vente)}
              disabled={!peutAnnuler || annulation.pending}
              className="btn-danger inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X className="size-4" />
              Annuler la vente
            </button>
          ) : null
        }
      />
      {onglet === "marche" && !loading && rows.length === 0 && !error && (
        <p className="mt-4 text-sm text-text-muted">
          Aucun véhicule n&apos;est actuellement proposé par un autre propriétaire.
        </p>
      )}
      <ConfirmDialog
        open={venteAAnnuler !== null}
        title="Annuler la vente"
        message={
          <>
            Retirer <strong>{venteAAnnuler ? nomVehiculeVente(venteAAnnuler) : ""}</strong> des
            ventes en cours ?
          </>
        }
        confirmLabel="Annuler la vente"
        onConfirm={annulerVente}
        onClose={() => setVenteAAnnuler(null)}
      />
    </>
  );
}

"use client";

import type { ReactNode } from "react";
import { Car } from "lucide-react";
import { CellTitle, DataTable, StatusDot, type Column } from "@/components/ui";
import { formatDate } from "@/lib/api";
import {
  descriptionVehiculeVente,
  nomAcheteurVente,
  nomVehiculeVente,
  nomVendeurVente,
  prixVente,
  statutVente,
} from "@/lib/ventesVehicules";
import { STATUTS_VENTE_VEHICULE, type StatutVenteVehicule, type VenteVehicule } from "@/types";

type Props = {
  rows: VenteVehicule[];
  loading?: boolean;
  error?: string;
  vendeur?: (vente: VenteVehicule) => ReactNode;
  statutParDefaut?: StatutVenteVehicule;
  actions?: (vente: VenteVehicule) => ReactNode;
};

export default function VentesTable({
  rows,
  loading = false,
  error,
  vendeur,
  statutParDefaut,
  actions,
}: Props) {
  const columns: Column<VenteVehicule>[] = [
    {
      label: "Véhicule",
      render: (vente) => (
        <CellTitle
          title={nomVehiculeVente(vente)}
          subtitle={descriptionVehiculeVente(vente) ?? undefined}
          icon={<Car className="size-5" />}
        />
      ),
    },
    { label: "Vendeur", render: (vente) => vendeur?.(vente) ?? nomVendeurVente(vente) },
    { label: "Acheteur", render: nomAcheteurVente },
    { label: "Prix", align: "right", render: prixVente },
    {
      label: "Notes",
      render: (vente) => (
        <span className="block max-w-md truncate" title={vente.notes ?? undefined}>
          {vente.notes || "—"}
        </span>
      ),
    },
    {
      label: "Mise en vente",
      render: (vente) => formatDate(vente.date_mise_en_vente),
    },
    {
      label: "Statut",
      render: (vente) => {
        const code = statutVente(vente, statutParDefaut);
        const status = (code && STATUTS_VENTE_VEHICULE[code]) ?? {
          label: code ?? "Statut indisponible",
          tone: "muted" as const,
        };
        return <StatusDot tone={status.tone} label={status.label} />;
      },
    },
  ];

  if (actions) columns.push({ label: "Actions", align: "right", render: actions });

  return <DataTable loading={loading} error={error} rows={rows} columns={columns} />;
}

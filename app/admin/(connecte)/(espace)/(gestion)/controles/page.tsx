"use client";

import { useEffect, useState } from "react";
import { Car, Plus } from "lucide-react";
import ControleFormFields, {
  CONTROLE_NUMBER_FIELDS,
} from "@/components/controles/ControleFormFields";
import ControleDetails from "@/components/controles/ControleDetails";
import ResultatDot from "@/components/controles/ResultatDot";
import FormModal from "@/components/FormModal";
import { CellTitle, DataTable, FilterTabs, PageHeader, type Tone } from "@/components/ui";
import { formatDate, readForm } from "@/lib/api";
import { peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import { serialiserAnomalies } from "@/lib/useMotifsAnomalies";
import { RESULTATS_CONTROLE, TYPES_CONTROLE, type Anomalie, type Controle } from "@/types";
import { useAuthStore, useControlesStore, useUnitesControleStore } from "@/stores";

type Onglet = "tous" | Controle["resultat"];

export default function ControlesPage() {
  const controles = useControlesStore();
  const unites = useUnitesControleStore((s) => s.items);
  const voitUnites = useAuthStore((s) => peutVoir(s.user, "unites"));
  const [formOpen, setFormOpen] = useState(false);
  const [anomalies, setAnomalies] = useState<Anomalie[]>([]);
  const enregistrement = useAction();
  const [onglet, setOnglet] = useState<Onglet>("tous");

  useEffect(() => {
    useControlesStore.getState().fetchAll();
  }, []);

  useEffect(() => {
    if (voitUnites) useUnitesControleStore.getState().fetchAll();
  }, [voitUnites]);

  const rows =
    onglet === "tous" ? controles.items : controles.items.filter((c) => c.resultat === onglet);

  const onglets: { key: Onglet; label: string; tone: Tone; count: number }[] = [
    { key: "tous", label: "Tous", tone: "primary", count: controles.items.length },
    ...(Object.keys(RESULTATS_CONTROLE) as Controle["resultat"][]).map((key) => ({
      key,
      label: RESULTATS_CONTROLE[key].label,
      tone: RESULTATS_CONTROLE[key].tone as Tone,
      count: controles.items.filter((c) => c.resultat === key).length,
    })),
  ];

  function ouvrir() {
    setAnomalies([]);
    setFormOpen(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const ok = await enregistrement.run(
      () =>
        controles.create({
          ...readForm(form, CONTROLE_NUMBER_FIELDS),
          ...(anomalies.length ? { anomalies: serialiserAnomalies(anomalies) } : {}),
        }),
      "Contrôle enregistré",
    );
    if (ok) setFormOpen(false);
  }

  return (
    <>
      <PageHeader
        title="Contrôles"
        subtitle="Historique des contrôles effectués"
        action={
          <button onClick={ouvrir} className="btn-primary flex items-center gap-2">
            <Plus className="size-4" />
            Nouveau contrôle
          </button>
        }
      />

      <FormModal
        size="lg"
        open={formOpen}
        title="Nouveau contrôle"
        subtitle="Les champs marqués * sont obligatoires."
        onClose={() => setFormOpen(false)}
        onSubmit={onSubmit}
        submitLabel="Enregistrer le contrôle"
        pending={enregistrement.pending}
      >
        <ControleFormFields
          unites={unites}
          voitUnites={voitUnites}
          anomalies={anomalies}
          onChangeAnomalies={setAnomalies}
        />
      </FormModal>

      <DataTable
        loading={controles.loading}
        error={controles.error}
        rows={rows}
        toolbar={<FilterTabs value={onglet} onChange={setOnglet} tabs={onglets} />}
        columns={[
          {
            label: "Véhicule",
            render: (c) => (
              <CellTitle
                title={c.immatriculation ?? `Contrôle n°${c.id}`}
                subtitle={formatDate(c.date_controle)}
                icon={<Car className="size-5" />}
              />
            ),
          },
          { label: "Type", render: (c) => TYPES_CONTROLE[c.type_controle] ?? c.type_controle },
          { label: "Chauffeur", render: (c) => c.chauffeur_nom ?? "—" },
          {
            label: "Agent",
            render: (c) => (
              <div>
                <p className="font-semibold text-text-main">
                  {c.agent_nom ||
                    [c.utilisateur_prenom, c.utilisateur_nom].filter(Boolean).join(" ") ||
                    c.agent_identifiant ||
                    "—"}
                </p>
                {c.corps_controle_type_nom && (
                  <p className="text-xs text-text-muted">{c.corps_controle_type_nom}</p>
                )}
              </div>
            ),
          },
          { label: "Résultat", render: (c) => <ResultatDot resultat={c.resultat} /> },
          {
            label: "Observations",
            render: (c) => (
              <span className="block max-w-xs truncate" title={c.observations ?? undefined}>
                {c.observations ?? "—"}
              </span>
            ),
          },
        ]}
        renderDetails={(c) => <ControleDetails controle={c} />}
      />
    </>
  );
}

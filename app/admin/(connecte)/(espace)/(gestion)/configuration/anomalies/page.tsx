"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Power, Trash2, TriangleAlert } from "lucide-react";
import FormModal from "@/components/FormModal";
import { ConfirmDialog } from "@/components/Modal";
import { ActifDot, CellTitle, DataTable, Field, PageHeader, RowActions } from "@/components/ui";
import { useAction } from "@/lib/useAction";
import { useMotifsAnomaliesStore, useTypesVehiculesStore } from "@/stores";
import type { MotifAnomalie, TypeVehicule } from "@/types";

function libelleTypeVehicule(motif: MotifAnomalie, typesVehicules: TypeVehicule[]) {
  if (motif.type_vehicule?.nom) return motif.type_vehicule.nom;
  if (motif.type_vehicule_nom) return motif.type_vehicule_nom;
  if (!motif.type_vehicule_id) return "Tous";
  return (
    typesVehicules.find((v) => Number(v.id) === Number(motif.type_vehicule_id))?.nom ??
    `#${motif.type_vehicule_id}`
  );
}

/** Gestion des motifs d'anomalies dynamiques proposés lors des contrôles. */
export default function MotifsAnomaliesPage() {
  const motifs = useMotifsAnomaliesStore();
  const typesVehicules = useTypesVehiculesStore((s) => s.items);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MotifAnomalie | null>(null);
  const [deleting, setDeleting] = useState<MotifAnomalie | null>(null);
  const enregistrement = useAction();
  const action = useAction();

  useEffect(() => {
    useMotifsAnomaliesStore.getState().fetchAll();
    useTypesVehiculesStore.getState().fetchAll();
  }, []);

  const vehiculesProposes = typesVehicules.filter(
    (v) => v.actif || Number(v.id) === Number(editing?.type_vehicule_id),
  );

  function ouvrir(motif: MotifAnomalie | null) {
    setEditing(motif);
    setFormOpen(true);
  }

  function fermer() {
    setFormOpen(false);
    setDeleting(null);
  }

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const saisie = new FormData(ev.currentTarget);
    const typeVehiculeRaw = String(saisie.get("type_vehicule_id") ?? "").trim();
    const body = {
      libelle: String(saisie.get("libelle") ?? "").trim(),
      type_vehicule_id: typeVehiculeRaw ? Number(typeVehiculeRaw) : null,
      actif: saisie.get("actif") === "on",
    };
    const ok = await enregistrement.run(
      () => (editing ? motifs.update(editing.id, body) : motifs.create(body)),
      `Motif « ${body.libelle} » ${editing ? "modifié" : "créé"}`,
    );
    if (ok) fermer();
  }

  function basculer(m: MotifAnomalie) {
    return action.run(
      () => motifs.update(m.id, { actif: !m.actif }),
      `« ${m.libelle} » ${m.actif ? "désactivé" : "activé"}`,
    );
  }

  async function onDelete() {
    if (!deleting) return;
    const ok = await action.run(
      () => motifs.remove(deleting.id),
      `Motif « ${deleting.libelle} » supprimé`,
    );
    if (ok) fermer();
  }

  return (
    <>
      <PageHeader
        title="Motifs d'anomalies"
        subtitle="Motifs proposés aux agents lors des contrôles sur le terrain"
        action={
          <button onClick={() => ouvrir(null)} className="btn-primary flex items-center gap-2">
            <Plus className="size-4" />
            Nouveau motif
          </button>
        }
      />

      <DataTable
        loading={motifs.loading}
        error={motifs.error}
        rows={motifs.items}
        columns={[
          {
            label: "Libellé",
            render: (m) => (
              <CellTitle title={m.libelle} icon={<TriangleAlert className="size-5" />} />
            ),
          },
          {
            label: "Type de véhicule associé",
            render: (m) => libelleTypeVehicule(m, typesVehicules),
          },
          {
            label: "Actif",
            render: (m) => <ActifDot actif={m.actif} />,
          },
          {
            label: "Actions",
            align: "right",
            render: (m) => (
              <RowActions
                actions={[
                  { label: "Modifier", icon: Pencil, onClick: () => ouvrir(m) },
                  {
                    label: m.actif ? "Désactiver" : "Activer",
                    icon: Power,
                    variant: m.actif ? undefined : "success",
                    onClick: () => basculer(m),
                  },
                  {
                    label: "Supprimer",
                    icon: Trash2,
                    variant: "danger",
                    onClick: () => setDeleting(m),
                  },
                ]}
              />
            ),
          },
        ]}
      />

      <FormModal
        size="sm"
        open={formOpen}
        title={editing ? "Modifier le motif d'anomalie" : "Nouveau motif d'anomalie"}
        subtitle={editing?.libelle}
        onClose={fermer}
        onSubmit={onSubmit}
        submitLabel={editing ? "Enregistrer" : "Créer"}
        pending={enregistrement.pending}
        formKey={editing?.id ?? "nouveau"}
      >
        <Field label="Libellé *">
          <input
            name="libelle"
            required
            defaultValue={editing?.libelle}
            placeholder="Ex. : Assurance expirée, défaut d'éclairage…"
            className="input-field"
          />
        </Field>
        <Field label="Type de véhicule">
          <select
            name="type_vehicule_id"
            defaultValue={editing?.type_vehicule_id ?? ""}
            className="input-field"
          >
            <option value="">Tous</option>
            {vehiculesProposes.map((v) => (
              <option key={v.id} value={v.id}>
                {v.nom}
              </option>
            ))}
            {editing?.type_vehicule_id &&
              !vehiculesProposes.some((v) => Number(v.id) === Number(editing.type_vehicule_id)) && (
              <option value={editing.type_vehicule_id}>
                #{editing.type_vehicule_id}
              </option>
            )}
          </select>
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="actif"
            defaultChecked={editing?.actif ?? true}
            className="size-4 accent-primary"
          />
          Actif
        </label>
      </FormModal>

      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer le motif d'anomalie"
        message={
          <>
            Supprimer <strong>{deleting?.libelle}</strong> ?
          </>
        }
        onConfirm={onDelete}
        onClose={fermer}
      />
    </>
  );
}

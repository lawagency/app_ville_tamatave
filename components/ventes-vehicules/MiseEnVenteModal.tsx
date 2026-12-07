"use client";

import type { FormEvent } from "react";
import Modal from "@/components/Modal";
import LoadingButton from "@/components/LoadingButton";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";
import { useAction } from "@/lib/useAction";
import { ventesVehiculesRoutes } from "@/lib/apiRoutes";
import type { Vehicule } from "@/types";

type Props = {
  vehicule: Vehicule;
  onClose: () => void;
  onSaved: () => Promise<void>;
};

export default function MiseEnVenteModal({ vehicule, onClose, onSaved }: Props) {
  const action = useAction();

  async function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const vehiculeId = Number(vehicule.id);
    const prix = String(form.get("prix") ?? "").trim();
    const ok = await action.run(async () => {
      if (!Number.isInteger(vehiculeId) || vehiculeId <= 0) {
        throw new Error("L’identifiant du véhicule est invalide. Rechargez la page puis réessayez.");
      }
      await api(ventesVehiculesRoutes.miseEnVente, "POST", {
        vehicule_id: vehiculeId,
        prix,
        notes: String(form.get("notes") ?? "").trim() || null,
      });
      await onSaved();
    }, "Véhicule mis en vente");
    if (ok) onClose();
  }

  return (
    <Modal open title="Mettre en vente" onClose={onClose}>
      <form onSubmit={soumettre} className="space-y-4">
        <p className="alert-info">
          La date de mise en vente sera enregistrée automatiquement à la validation.
        </p>
        <p className="font-semibold">{vehicule.immatriculation}</p>
        <Field label="Prix demandé (Ar)">
          <input
            name="prix"
            type="number"
            min="1"
            step="1"
            required
            className="input-field"
            placeholder="Ex. 25000000"
          />
        </Field>
        <Field label="Notes">
          <textarea
            name="notes"
            rows={3}
            className="input-field h-auto"
            placeholder="Informations utiles pour l'acheteur"
          />
        </Field>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-ghost" disabled={action.pending}>
            Annuler
          </button>
          <LoadingButton type="submit" loading={action.pending} className="btn-primary">
            Mettre en vente
          </LoadingButton>
        </div>
      </form>
    </Modal>
  );
}

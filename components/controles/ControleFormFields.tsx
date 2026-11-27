"use client";

import { ClipboardCheck, Link2, MapPin, Plus, TriangleAlert, X } from "lucide-react";
import { FormSection } from "@/components/FormModal";
import { Field } from "@/components/ui";
import {
  GRAVITES,
  RESULTATS_CONTROLE,
  TYPES_ANOMALIE,
  TYPES_CONTROLE,
  type Anomalie,
  type Controle,
  type UniteControle,
} from "@/types";

export const NOUVELLE_ANOMALIE: Anomalie = {
  type_anomalie: "document_manquant",
  gravite: "normale",
  description: "",
};

export const CONTROLE_NUMBER_FIELDS = [
  "vehicule_id",
  "chauffeur_id",
  "proprietaire_id",
  "corps_controle_id",
  "latitude",
  "longitude",
];

type Props = {
  unites: UniteControle[];
  voitUnites: boolean;
  anomalies: Anomalie[];
  onChangeAnomalies: React.Dispatch<React.SetStateAction<Anomalie[]>>;
  defaults?: {
    type_controle?: Controle["type_controle"];
    resultat?: Controle["resultat"];
    vehicule_id?: string;
    chauffeur_id?: string;
    proprietaire_id?: string;
    observations?: string;
  };
};

/** Champs partagés entre la modale de création et la page `/admin/controles/nouveau`. */
export default function ControleFormFields({
  unites,
  voitUnites,
  anomalies,
  onChangeAnomalies,
  defaults,
}: Props) {
  function updateAnomalie(index: number, patch: Partial<Anomalie>) {
    onChangeAnomalies((list) => list.map((a, i) => (i === index ? { ...a, ...patch } : a)));
  }

  return (
    <>
      <FormSection title="Contrôle" icon={ClipboardCheck}>
        <Field label="Type de contrôle *">
          <select
            name="type_controle"
            required
            className="input-field"
            defaultValue={defaults?.type_controle ?? "terrain"}
          >
            {Object.entries(TYPES_CONTROLE).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Résultat *">
          <select
            name="resultat"
            required
            className="input-field"
            defaultValue={defaults?.resultat ?? "en_verification"}
          >
            {Object.entries(RESULTATS_CONTROLE).map(([value, r]) => (
              <option key={value} value={value}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Unité de contrôle">
          {voitUnites ? (
            <select name="corps_controle_id" className="input-field" defaultValue="">
              <option value="">Aucune</option>
              {unites.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nom}
                </option>
              ))}
            </select>
          ) : (
            <input name="corps_controle_id" type="number" min={1} className="input-field" />
          )}
        </Field>
        <Field label="Identifiant agent">
          <input name="agent_identifiant" className="input-field" />
        </Field>
      </FormSection>

      <FormSection title="Concerné" icon={Link2}>
        <Field label="N° véhicule">
          <input
            name="vehicule_id"
            type="number"
            min={1}
            defaultValue={defaults?.vehicule_id ?? ""}
            className="input-field"
          />
        </Field>
        <Field label="N° chauffeur">
          <input
            name="chauffeur_id"
            type="number"
            min={1}
            defaultValue={defaults?.chauffeur_id ?? ""}
            className="input-field"
          />
        </Field>
        <Field label="N° propriétaire">
          <input
            name="proprietaire_id"
            type="number"
            min={1}
            defaultValue={defaults?.proprietaire_id ?? ""}
            className="input-field"
          />
        </Field>
      </FormSection>

      <FormSection title="Lieu et observations" icon={MapPin}>
        <Field label="Latitude">
          <input name="latitude" type="number" step="any" className="input-field" />
        </Field>
        <Field label="Longitude">
          <input name="longitude" type="number" step="any" className="input-field" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Observations">
            <textarea
              name="observations"
              rows={3}
              defaultValue={defaults?.observations ?? ""}
              className="input-field"
            />
          </Field>
        </div>
      </FormSection>

      <FormSection title={`Anomalies (${anomalies.length})`} icon={TriangleAlert} columns={1}>
        {anomalies.map((a, i) => (
          <div key={i} className="space-y-3 rounded-md border border-border bg-background p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Anomalie {i + 1}</p>
              <button
                type="button"
                onClick={() => onChangeAnomalies((list) => list.filter((_, j) => j !== i))}
                className="icon-btn hover:text-danger"
                aria-label="Retirer l'anomalie"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Type">
                <select
                  value={a.type_anomalie}
                  onChange={(e) =>
                    updateAnomalie(i, {
                      type_anomalie: e.target.value as Anomalie["type_anomalie"],
                    })
                  }
                  className="input-field"
                >
                  {Object.entries(TYPES_ANOMALIE).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Gravité">
                <select
                  value={a.gravite}
                  onChange={(e) =>
                    updateAnomalie(i, { gravite: e.target.value as Anomalie["gravite"] })
                  }
                  className="input-field"
                >
                  {Object.entries(GRAVITES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Description *">
              <input
                required
                value={a.description}
                onChange={(e) => updateAnomalie(i, { description: e.target.value })}
                className="input-field"
              />
            </Field>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChangeAnomalies((list) => [...list, NOUVELLE_ANOMALIE])}
          className="btn-ghost inline-flex w-fit items-center gap-2 text-sm"
        >
          <Plus className="size-4" />
          Ajouter une anomalie
        </button>
      </FormSection>
    </>
  );
}

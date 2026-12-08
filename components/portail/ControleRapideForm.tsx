"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck, WifiOff } from "lucide-react";
import LoadingButton from "@/components/LoadingButton";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";
import { controlesRoutes } from "@/lib/apiRoutes";
import { queueOfflineControle } from "@/lib/offlineControl";
import { serialiserAnomalies, useMotifsAnomalies } from "@/lib/useMotifsAnomalies";
import { toast, useOfflineStore } from "@/stores";
import {
  GRAVITES,
  RESULTATS_CONTROLE,
  type Anomalie,
  type Controle,
} from "@/types";

type Props = {
  typeControle: Controle["type_controle"];
  defaultResultat?: Controle["resultat"];
  vehiculeId?: number;
  typeVehiculeId?: number;
  chauffeurId?: number;
  proprietaireId?: number;
  referenceCode?: string;
  onSuccess?: () => void;
};

export default function ControleRapideForm({
  typeControle,
  defaultResultat = "autorise",
  vehiculeId,
  typeVehiculeId,
  chauffeurId,
  proprietaireId,
  referenceCode,
  onSuccess,
}: Props) {
  const online = useOfflineStore((s) => s.online);
  const { motifs, loading: motifsLoading } = useMotifsAnomalies(typeVehiculeId);
  const [resultat, setResultat] = useState<Controle["resultat"]>(defaultResultat);
  const [observations, setObservations] = useState("");
  const [avecAnomalie, setAvecAnomalie] = useState(defaultResultat === "non_autorise");
  const [motifSelection, setMotifSelection] = useState<string>("");
  const [gravite, setGravite] = useState<Anomalie["gravite"]>("haute");
  const [descriptionAnomalie, setDescriptionAnomalie] = useState("");
  const [pending, setPending] = useState(false);

  /** Synchronisation : si le motif sélectionné n'existe plus dans la liste, bascule sur "Autre". */
  useEffect(() => {
    if (motifSelection !== "autre" && !motifs.some((m) => String(m.id) === motifSelection)) {
      setMotifSelection("autre");
    }
  }, [motifs, motifSelection]);

  const selectionEffective =
    motifSelection === "autre" || !motifs.some((m) => String(m.id) === motifSelection)
      ? "autre"
      : motifSelection;
  const estAutre = selectionEffective === "autre";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (avecAnomalie && estAutre && !descriptionAnomalie.trim()) {
      toast.error("Veuillez préciser le motif de l'anomalie.");
      return;
    }
    setPending(true);

    const anomalies: Anomalie[] = avecAnomalie
      ? serialiserAnomalies([
          {
            motif_anomalie_id: estAutre ? null : Number(selectionEffective),
            gravite,
            description: estAutre ? descriptionAnomalie.trim() : undefined,
          },
        ])
      : [];

    const payload = {
      type_controle: typeControle,
      resultat,
      ...(vehiculeId ? { vehicule_id: Number(vehiculeId) } : {}),
      ...(chauffeurId ? { chauffeur_id: Number(chauffeurId) } : {}),
      ...(proprietaireId ? { proprietaire_id: Number(proprietaireId) } : {}),
      observations:
        observations.trim() || (referenceCode ? `Contrôle QR (${referenceCode})` : undefined),
      ...(anomalies.length > 0 ? { anomalies } : {}),
    };

    try {
      if (online) {
        try {
          await api(controlesRoutes.list, "POST", payload);
          toast.success("Contrôle enregistré");
        } catch (err) {
          // Si le réseau vient de couper pendant la requête, on bascule en file locale
          if (typeof navigator !== "undefined" && !navigator.onLine) {
            useOfflineStore.getState().setOnline(false);
            await queueOfflineControle(payload);
            await useOfflineStore.getState().refreshPending();
            toast.info("Hors-ligne : contrôle enregistré localement pour synchronisation.");
          } else {
            throw err;
          }
        }
      } else {
        await queueOfflineControle(payload);
        await useOfflineStore.getState().refreshPending();
        toast.info("Mode hors-ligne : contrôle mis en file d'attente.");
      }

      setObservations("");
      setDescriptionAnomalie("");
      onSuccess?.();
    } catch (err) {
      toast.error((err as Error).message || "Impossible d'enregistrer le contrôle.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-md border border-border bg-background p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="card-title flex items-center gap-2">
          <ClipboardCheck className="size-4 text-primary" />
          Contrôle rapide
        </p>
        {!online && (
          <span className="badge badge-warning inline-flex items-center gap-1">
            <WifiOff className="size-3" />
            Enregistrement hors-ligne
          </span>
        )}
      </div>

      <Field label="Résultat *">
        <select
          value={resultat}
          onChange={(e) => setResultat(e.target.value as Controle["resultat"])}
          className="input-field bg-surface"
          required
        >
          {Object.entries(RESULTATS_CONTROLE).map(([value, info]) => (
            <option key={value} value={value}>
              {info.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Observations">
        <textarea
          rows={2}
          value={observations}
          onChange={(e) => setObservations(e.target.value)}
          placeholder="Remarques sur le contrôle terrain…"
          className="input-field bg-surface"
        />
      </Field>

      <label className="flex items-center gap-2 text-sm font-medium text-text-main">
        <input
          type="checkbox"
          checked={avecAnomalie}
          onChange={(e) => setAvecAnomalie(e.target.checked)}
          className="size-4 accent-primary"
        />
        Signaler une anomalie
      </label>

      {avecAnomalie && (
        <div className="grid gap-3 rounded-md border border-border bg-surface p-3 sm:grid-cols-2">
          <Field label="Motif de l'anomalie">
            <select
              value={selectionEffective}
              onChange={(e) => setMotifSelection(e.target.value)}
              disabled={motifsLoading && motifs.length === 0}
              className="input-field"
            >
              {motifs.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {m.libelle}
                </option>
              ))}
              <option value="autre">Autre</option>
            </select>
          </Field>
          <Field label="Gravité">
            <select
              value={gravite}
              onChange={(e) => setGravite(e.target.value as Anomalie["gravite"])}
              className="input-field"
            >
              {Object.entries(GRAVITES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          {estAutre && (
            <div className="sm:col-span-2">
              <Field label="Précisez le motif *">
                <input
                  required
                  value={descriptionAnomalie}
                  onChange={(e) => setDescriptionAnomalie(e.target.value)}
                  placeholder="Ex. : Assurance expirée, défaut de pièce…"
                  className="input-field"
                />
              </Field>
            </div>
          )}
        </div>
      )}

      <LoadingButton type="submit" loading={pending} className="btn-primary w-full">
        {online ? "Enregistrer le contrôle" : "Enregistrer hors-ligne"}
      </LoadingButton>
    </form>
  );
}

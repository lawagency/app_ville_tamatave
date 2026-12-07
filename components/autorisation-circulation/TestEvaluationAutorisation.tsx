"use client";

import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { Field, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { parametresAutorisationCirculationRoutes } from "@/lib/apiRoutes";
import { peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import {
  useAuthStore,
  useChauffeursStore,
  useProprietairesStore,
  useVehiculesStore,
} from "@/stores";
import {
  STATUTS_RESULTAT_AUTORISATION,
  type ResultatEvaluationAutorisation,
} from "@/types";

export default function TestEvaluationAutorisation() {
  const user = useAuthStore((s) => s.user);
  const voitVehicules = peutVoir(user, "vehicules");
  const voitChauffeurs = peutVoir(user, "chauffeurs");
  const voitProprietaires = peutVoir(user, "proprietaires");

  const vehicules = useVehiculesStore((s) => s.items);
  const chauffeurs = useChauffeursStore((s) => s.items);
  const proprietaires = useProprietairesStore((s) => s.items);

  const action = useAction();
  const [vehiculeId, setVehiculeId] = useState("");
  const [chauffeurId, setChauffeurId] = useState("");
  const [proprietaireId, setProprietaireId] = useState("");
  const [resultat, setResultat] = useState<ResultatEvaluationAutorisation | null>(null);

  useEffect(() => {
    if (voitVehicules) useVehiculesStore.getState().fetchAll();
    if (voitChauffeurs) useChauffeursStore.getState().fetchAll();
    if (voitProprietaires) useProprietairesStore.getState().fetchAll();
  }, [voitVehicules, voitChauffeurs, voitProprietaires]);

  async function evaluer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const entrees = [
      ["vehiculeId", vehiculeId.trim()],
      ["chauffeurId", chauffeurId.trim()],
      ["proprietaireId", proprietaireId.trim()],
    ].filter(([, value]) => value !== "");

    if (entrees.length === 0) {
      void action.run(async () => {
        throw new Error("Sélectionnez ou saisissez au moins un véhicule, chauffeur ou propriétaire.");
      });
      return;
    }

    const body = Object.fromEntries(entrees.map(([key, value]) => [key, Number(value)]));
    const ok = await action.run(async () => {
      setResultat(
        await api<ResultatEvaluationAutorisation>(
          parametresAutorisationCirculationRoutes.evaluer,
          "POST",
          body,
        ),
      );
    }, "Évaluation terminée");
    if (!ok) setResultat(null);
  }

  return (
    <section className="card mt-6">
      <div className="flex items-center gap-2">
        <FlaskConical className="size-4 text-primary" />
        <h2 className="card-title">Tester une autorisation</h2>
      </div>
      <p className="mt-1 text-sm text-text-muted">
        Le système applique la première règle active qui correspond, par priorité croissante.
      </p>

      <form onSubmit={evaluer} className="mt-5 grid gap-4 sm:grid-cols-3">
        <Field label="Véhicule">
          {voitVehicules && vehicules.length > 0 ? (
            <select
              name="vehiculeId"
              value={vehiculeId}
              onChange={(e) => setVehiculeId(e.target.value)}
              className="input-field"
            >
              <option value="">Aucun</option>
              {vehicules.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.immatriculation}
                  {v.marque || v.modele
                    ? ` — ${[v.marque, v.modele].filter(Boolean).join(" ")}`
                    : ""}
                </option>
              ))}
            </select>
          ) : (
            <input
              name="vehiculeId"
              type="number"
              min={1}
              step={1}
              value={vehiculeId}
              onChange={(e) => setVehiculeId(e.target.value)}
              placeholder="ID du véhicule"
              className="input-field"
              inputMode="numeric"
            />
          )}
        </Field>

        <Field label="Chauffeur">
          {voitChauffeurs && chauffeurs.length > 0 ? (
            <select
              name="chauffeurId"
              value={chauffeurId}
              onChange={(e) => setChauffeurId(e.target.value)}
              className="input-field"
            >
              <option value="">Aucun</option>
              {chauffeurs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.prenom} {c.nom.toUpperCase()} ({c.identifiant})
                </option>
              ))}
            </select>
          ) : (
            <input
              name="chauffeurId"
              type="number"
              min={1}
              step={1}
              value={chauffeurId}
              onChange={(e) => setChauffeurId(e.target.value)}
              placeholder="ID du chauffeur"
              className="input-field"
              inputMode="numeric"
            />
          )}
        </Field>

        <Field label="Propriétaire">
          {voitProprietaires && proprietaires.length > 0 ? (
            <select
              name="proprietaireId"
              value={proprietaireId}
              onChange={(e) => setProprietaireId(e.target.value)}
              className="input-field"
            >
              <option value="">Aucun</option>
              {proprietaires.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.prenom} {p.nom.toUpperCase()} ({p.identifiant})
                </option>
              ))}
            </select>
          ) : (
            <input
              name="proprietaireId"
              type="number"
              min={1}
              step={1}
              value={proprietaireId}
              onChange={(e) => setProprietaireId(e.target.value)}
              placeholder="ID du propriétaire"
              className="input-field"
              inputMode="numeric"
            />
          )}
        </Field>

        <div className="flex items-end gap-3 sm:col-span-3">
          <button type="submit" className="btn-primary" disabled={action.pending}>
            {action.pending ? "Évaluation…" : "Évaluer"}
          </button>
          {resultat && (
            <button
              type="button"
              onClick={() => {
                setVehiculeId("");
                setChauffeurId("");
                setProprietaireId("");
                setResultat(null);
              }}
              className="btn-ghost"
            >
              Réinitialiser
            </button>
          )}
        </div>
      </form>

      {resultat && (
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <StatusBadge
            tone={STATUTS_RESULTAT_AUTORISATION[resultat.statut_resultat].tone}
            label={STATUTS_RESULTAT_AUTORISATION[resultat.statut_resultat].label}
          />
          <span className="text-sm font-medium text-text-main">{resultat.parametre_nom}</span>
          {resultat.parametre_id !== null && (
            <span className="text-xs text-text-muted">Règle #{resultat.parametre_id}</span>
          )}
        </div>
      )}
    </section>
  );
}

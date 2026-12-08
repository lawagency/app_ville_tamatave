"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { motifsAnomaliesRoutes } from "@/lib/apiRoutes";
import type { Anomalie, MotifAnomalie } from "@/types";

const CACHE_PREFIX = "motifs_anomalies_v1_";

function lireCacheMotifs(cle: string): MotifAnomalie[] {
  if (typeof window === "undefined") return [];
  try {
    const brut = window.localStorage.getItem(`${CACHE_PREFIX}${cle}`);
    if (!brut) return [];
    const parsed = JSON.parse(brut);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function ecrireCacheMotifs(cle: string, motifs: MotifAnomalie[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${CACHE_PREFIX}${cle}`, JSON.stringify(motifs));
  } catch {
    // Stockage bloqué : ignoré
  }
}

/**
 * Charge les motifs d'anomalies actifs (filtrés par type de véhicule si connu),
 * avec repli sur le cache local en mode hors-ligne.
 */
export function useMotifsAnomalies(typeVehiculeId?: number | null) {
  const cle = typeVehiculeId ? String(typeVehiculeId) : "all";
  const [etat, setEtat] = useState<{ cle: string; motifs: MotifAnomalie[] } | null>(null);

  useEffect(() => {
    let actif = true;
    const params = new URLSearchParams({ actif: "true" });
    if (typeVehiculeId) params.set("type_vehicule_id", String(typeVehiculeId));

    api<MotifAnomalie[]>(`${motifsAnomaliesRoutes.list}?${params.toString()}`)
      .then((liste) => {
        const actifs = Array.isArray(liste) ? liste.filter((m) => m.actif !== false) : [];
        ecrireCacheMotifs(cle, actifs);
        if (actif) setEtat({ cle, motifs: actifs });
      })
      .catch(() => {
        const cached = lireCacheMotifs(cle);
        if (actif) setEtat({ cle, motifs: cached });
      });

    return () => {
      actif = false;
    };
  }, [cle, typeVehiculeId]);

  const motifs = etat?.cle === cle ? etat.motifs : lireCacheMotifs(cle);
  const loading = etat?.cle !== cle;

  return { motifs, loading };
}

/** Prépare les anomalies pour `POST /controles` : envoie `motif_anomalie_id` (+ `description`). */
export function serialiserAnomalies(anomalies: Anomalie[]): Anomalie[] {
  return anomalies.map((a) => {
    const description = a.description?.trim();
    return {
      ...(a.motif_anomalie_id ? { motif_anomalie_id: Number(a.motif_anomalie_id) } : {}),
      gravite: a.gravite,
      ...(description ? { description } : {}),
    };
  });
}

/** Vide le cache localStorage des motifs d'anomalies (appelé au logout). */
export function clearCacheMotifs() {
  if (typeof window === "undefined") return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(CACHE_PREFIX)) keys.push(key);
    }
    keys.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Stockage bloqué : ignoré
  }
}

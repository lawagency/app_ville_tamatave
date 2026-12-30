import { RESULTATS_CONTROLE, STATUTS_CONTROLE, TYPES_CONTROLE, type Controle } from "@/types";

/** Libellé français d'un type de contrôle (valeurs de `TYPES_CONTROLE`). */
export function libelleTypeControle(type?: string | null) {
  if (!type) return null;
  return TYPES_CONTROLE[type as keyof typeof TYPES_CONTROLE] ?? type;
}

/** Libellé et ton d'un résultat de contrôle. */
export function infosResultatControle(resultat?: string | null) {
  if (!resultat) return { label: "—", tone: "muted" as const };
  const info = RESULTATS_CONTROLE[resultat as keyof typeof RESULTATS_CONTROLE];
  return info ?? { label: resultat, tone: "muted" as const };
}

/** Libellé et ton d'un statut de contrôle. */
export function infosStatutControle(statut?: string | null) {
  if (!statut) return null;
  const info = STATUTS_CONTROLE[statut as keyof typeof STATUTS_CONTROLE];
  return info ?? { label: statut, tone: "muted" as const };
}

/** Immatriculation réelle du véhicule, si elle est renseignée. */
export function immatriculationControle(controle: Controle) {
  const immatriculation = controle.immatriculation?.trim();
  return immatriculation ? immatriculation : null;
}

/** Titre du véhicule dans la liste : immatriculation, sinon numéro de contrôle. */
export function vehiculeControle(controle: Controle) {
  return immatriculationControle(controle) ?? `Contrôle n°${controle.id}`;
}

/** Nom du chauffeur : prénom et nom quand ils existent. */
export function nomChauffeurControle(controle: Controle) {
  const complet = [controle.chauffeur_prenom, controle.chauffeur_nom]
    .map((partie) => partie?.trim())
    .filter(Boolean)
    .join(" ");
  return complet || controle.chauffeur_nom?.trim() || null;
}

/** Nom de l'agent : nom complet, sinon identifiant. */
export function nomAgentControle(controle: Controle) {
  return (
    controle.agent_nom?.trim() ||
    [controle.utilisateur_prenom, controle.utilisateur_nom]
      .map((partie) => partie?.trim())
      .filter(Boolean)
      .join(" ") ||
    controle.agent_identifiant?.trim() ||
    null
  );
}

/** Point GPS du contrôle quand les coordonnées existent. */
export function coordonneesControle(controle: Controle) {
  const latitude = controle.latitude == null ? "" : String(controle.latitude).trim();
  const longitude = controle.longitude == null ? "" : String(controle.longitude).trim();
  if (!latitude && !longitude) return null;
  return [latitude || "—", longitude || "—"].join(" ; ");
}

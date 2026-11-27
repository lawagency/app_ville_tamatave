import type { CibleDocument } from "./document";

export type StatutResultatAutorisation =
  | "autorise"
  | "a_renouveler"
  | "non_autorise"
  | "en_verification";

export const STATUTS_RESULTAT_AUTORISATION: Record<
  StatutResultatAutorisation,
  { label: string; tone: "success" | "warning" | "danger" | "muted" }
> = {
  autorise: { label: "Autorisé", tone: "success" },
  a_renouveler: { label: "À renouveler", tone: "warning" },
  non_autorise: { label: "Non autorisé", tone: "danger" },
  en_verification: { label: "En vérification", tone: "muted" },
};

export type ConditionDocumentExpire = {
  type_document: string;
  cible: CibleDocument;
};

export type ConditionsAutorisation = {
  documents_expires?: ConditionDocumentExpire[];
  [condition: string]: unknown;
};

export type ParametreAutorisationCirculation = {
  id: number;
  nom: string;
  description: string | null;
  conditions: ConditionsAutorisation;
  statut_resultat: StatutResultatAutorisation;
  priorite: number;
  actif: boolean;
  created_at: string;
  updated_at: string;
};

export type ResultatEvaluationAutorisation = {
  parametre_id: number | null;
  parametre_nom: string;
  statut_resultat: StatutResultatAutorisation;
};

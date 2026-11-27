export const TYPES_ALERTE = {
  document_expire: "Document expiré",
  document_bientot_expire: "Document bientôt expiré",
  document_soumis: "Document soumis",
  dossier_incomplet: "Dossier incomplet",
  vehicule_sans_chauffeur: "Véhicule sans chauffeur",
  vehicule_en_vente: "Véhicule mis en vente",
  chauffeur_sans_affectation: "Chauffeur sans affectation",
  changement_proprietaire: "Changement de propriétaire",
  suspension_statut: "Suspension ou changement de statut",
  controle_a_suivre: "Contrôle à suivre",
  paiement_impaye: "Paiement impayé",
  vehicule_non_conforme: "Véhicule non conforme",
  chauffeur_blackliste: "Chauffeur blacklisté",
  vente_en_attente: "Vente en attente",
  attribution_en_attente: "Attribution en attente",
  autre: "Autre alerte",
} as const;

export type TypeAlerte = keyof typeof TYPES_ALERTE;

export const STATUTS_ALERTE = {
  nouvelle: "Nouvelle",
  lue: "Lue",
  traitee: "Traitée",
  ignoree: "Ignorée",
} as const;
export type STATUTS_ALERTE = keyof typeof STATUTS_ALERTE;

export const GRAVITES_ALERTE = {
  basse: "Basse",
  normale: "Normale",
  haute: "Haute",
  critique: "Critique",
} as const;
export type GRAVITES_ALERTE = keyof typeof GRAVITES_ALERTE;

export type CibleAlerte =
  | "vehicule"
  | "chauffeur"
  | "proprietaire"
  | "document"
  | "paiement"
  | "controle";

export type Alerte = {
  id: number;
  type_alerte: TypeAlerte;
  gravite: GRAVITES_ALERTE;
  cible_type: CibleAlerte | null;
  cible_id: number | null;
  document_id: number | null;
  controle_id: number | null;
  message: string;
  statut: STATUTS_ALERTE;
  lu: boolean;
  created_at: string;
};

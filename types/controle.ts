export const TYPES_CONTROLE = {
  terrain: "Terrain",
  bureau: "Bureau",
  qr_scan: "Scan QR",
  recherche_manuelle: "Recherche manuelle",
};

export const RESULTATS_CONTROLE = {
  autorise: { label: "Autorisé", tone: "success" },
  a_renouveler: { label: "À renouveler", tone: "warning" },
  non_autorise: { label: "Non autorisé", tone: "danger" },
  en_verification: { label: "En vérification", tone: "muted" },
} as const;

/** Statuts d'un contrôle (valeurs de la colonne `statut`). */
export const STATUTS_CONTROLE = {
  en_attente: { label: "En attente", tone: "warning" },
  traitee: { label: "Traitée", tone: "success" },
  validee: { label: "Validée", tone: "primary" },
} as const;

export const TYPES_ANOMALIE = {
  document_manquant: "Document manquant",
  document_expire: "Document expiré",
  chauffeur_non_affecte: "Chauffeur non affecté",
  chauffeur_blackliste: "Chauffeur blacklisté",
  vehicule_non_enregistre: "Véhicule non enregistré",
  paiement_impaye: "Paiement impayé",
  qr_invalide: "QR invalide",
  autre: "Autre",
};

export const GRAVITES = {
  basse: "Basse",
  normale: "Normale",
  haute: "Haute",
  critique: "Critique",
};

export type MotifAnomalie = {
  id: number;
  libelle: string;
  type_vehicule_id: number | null;
  type_vehicule_nom?: string | null;
  type_vehicule?: { id: number; nom: string } | null;
  actif: boolean;
  created_at?: string;
};

export type Anomalie = {
  motif_anomalie_id?: number | null;
  motif_anomalie_libelle?: string | null;
  motif_libelle?: string | null;
  motif_anomalie?: { id: number; libelle: string } | null;
  /** Ancien champ conservé uniquement pour l'affichage de l'historique. */
  type_anomalie?: keyof typeof TYPES_ANOMALIE;
  gravite: keyof typeof GRAVITES;
  description?: string | null;
};

export type Controle = {
  id: number;
  date_controle: string;
  agent_identifiant: string | null;
  agent_nom?: string | null;
  corps_controle_nom?: string | null;
  corps_controle_type_nom?: string | null;
  utilisateur_nom?: string | null;
  utilisateur_prenom?: string | null;
  vehicule_id: number | null;
  chauffeur_id: number | null;
  proprietaire_id: number | null;
  type_controle: keyof typeof TYPES_CONTROLE;
  resultat: keyof typeof RESULTATS_CONTROLE;
  observations: string | null;
  immatriculation: string | null;
  chauffeur_nom: string | null;
  // Champs complémentaires renvoyés par GET /controles/mes-controles
  statut?: keyof typeof STATUTS_CONTROLE;
  reference?: string | null;
  service_rattachement?: string | null;
  suites_donnees?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  hors_ligne?: boolean;
  date_synchronisation?: string | null;
  created_at?: string;
  updated_at?: string;
  vehicule_identifiant?: string | null;
  chauffeur_prenom?: string | null;
};

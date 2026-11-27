/** À qui un type de document s'applique (colonne `types_documents.cibles`). */
export const CIBLES_DOCUMENT = {
  proprietaire: "Propriétaire",
  vehicule: "Véhicule",
  chauffeur: "Chauffeur",
} as const;

export type CibleDocument = keyof typeof CIBLES_DOCUMENT;

export const UNITES_DUREE = {
  jour: { un: "jour", plusieurs: "jours" },
  mois: { un: "mois", plusieurs: "mois" },
  annee: { un: "an", plusieurs: "ans" },
} as const;

export type UniteDuree = keyof typeof UNITES_DUREE;

/** Type de document (table `types_documents`) : carte grise, assurance, permis… */
export type TypeDocument = {
  id: number;
  nom: string;
  /** Durée de validité ; vide : le document n'expire pas. */
  duree_valeur: number | null;
  duree_unite: UniteDuree | null;
  cibles: CibleDocument[];
  /** Identifiants des types de véhicules concernés (vide = tous les types de véhicules). */
  types_vehicules_ids?: number[];
  /** Noms éventuels retournés par l'API. */
  types_vehicules_noms?: string[];
  /** Objets éventuels retournés par l'API. */
  types_vehicules?: { id: number; nom: string }[];
  actif: boolean;
  created_at: string;
};

/** Sous-type d'un type de document (table `types_documents_sous_types`) : catégories de permis… */
export type SousTypeDocument = {
  id: number;
  type_document_id: number;
  nom: string;
  description?: string;
  actif: boolean;
  created_at: string;
  updated_at: string;
  /** Nom du type parent, joint par la liste. */
  type_document_nom?: string;
};

/** Un document administratif (table `documents`) : carte grise, permis, assurance… */
export type Document = {
  id: number;
  commune_id: number;
  type_document_id: number;
  sous_type_id?: number;
  numero?: string;
  organisme_emetteur?: string;
  chemin_fichier: Record<string, unknown>;
  date_emission?: string;
  date_validite?: string;
  chauffeur_id?: number;
  vehicule_id?: number;
  proprietaire_id?: number;
  statut: string;
  /** Statut calculé par l'API selon la date de validité (seuil d'alerte inclus). */
  statut_effectif?: string;
  /** Valeur persistée, distincte du statut calculé au fil du temps. */
  statut_stocke?: string;
  document_remplace_id?: number;
  date_enregistrement: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  /** Jointure `types_documents.nom`. */
  type_document_nom?: string;
  /** Jointure `types_documents.cibles`. */
  type_document_cibles?: CibleDocument[];
  /** Jointure `types_documents_sous_types.nom`. */
  sous_type_nom?: string;
  /** Jointure `chauffeurs`. */
  chauffeur_identifiant?: string;
  /** Jointure `chauffeurs`. */
  chauffeur_nom?: string;
  /** Jointure `vehicules`. */
  vehicule_immatriculation?: string;
  /** Jointure `vehicules`. */
  vehicule_identifiant?: string;
  /** Jointure `proprietaires`. */
  proprietaire_identifiant?: string;
  /** Jointure `proprietaires`. */
  proprietaire_nom?: string;
};
import type { TypeDocument } from "./document";

/** Canal de notification pour une règle d'alerte. */
export const CANAUX_ALERTE = {
  dashboard: "Dashboard",
  email: "Email",
  sms: "SMS",
  tous: "Tous",
} as const;

export type CanalAlerte = keyof typeof CANAUX_ALERTE;

/** Règle de configuration d'alerte (table `parametres_alertes`). */
export type ParametreAlerte = {
  id: number;
  commune_id: number;
  /** Type de document concerné. `null` = tous les documents. */
  type_document_id: number | null;
  /** Jointure `types_documents.nom`. */
  type_document_nom?: string;
  /** Nombre de jours avant expiration pour déclencher l'alerte. */
  jours_avant: number;
  /** Canal(s) de notification. */
  canal: CanalAlerte;
  /** Si la règle est active. */
  actif: boolean;
  created_at: string;
  updated_at: string;
};

/** Données pour créer/modifier une règle (sans id, dates, commune_id). */
export type ParametreAlerteInput = {
  type_document_id: number | null;
  jours_avant: number;
  canal: CanalAlerte;
  actif: boolean;
};

/** Option pour le select "Type de document" (inclut "Tous les documents"). */
export type TypeDocumentOption = { id: number | null; nom: string } & Pick<TypeDocument, "duree_valeur" | "duree_unite" | "cibles" | "actif" | "created_at" | "types_vehicules_ids" | "types_vehicules_noms" | "types_vehicules">;
export type CibleQrCode = "vehicule" | "chauffeur" | "proprietaire";
export type StatutQrCode = "actif" | "revoque" | "expire";
export type StatutCirculationScan = "autorise" | "a_renouveler" | "non_autorise";

export const CIBLES_QR_CODE: Record<CibleQrCode, string> = {
  vehicule: "Véhicule",
  chauffeur: "Chauffeur",
  proprietaire: "Propriétaire",
};

export const STATUTS_CIRCULATION_SCAN: Record<
  StatutCirculationScan,
  { label: string; bandeau: string; tone: "success" | "warning" | "danger" }
> = {
  autorise: {
    label: "Autorisé",
    bandeau: "AUTORISÉ À CIRCULER",
    tone: "success",
  },
  a_renouveler: {
    label: "À renouveler",
    bandeau: "À RENOUVELER",
    tone: "warning",
  },
  non_autorise: {
    label: "Non autorisé",
    bandeau: "NON AUTORISÉ À CIRCULER",
    tone: "danger",
  },
};

export const STATUTS_QR_CODE: Record<
  StatutQrCode,
  { label: string; tone: "success" | "danger" | "warning" }
> = {
  actif: { label: "Actif", tone: "success" },
  revoque: { label: "Révoqué", tone: "danger" },
  expire: { label: "Expiré", tone: "warning" },
};

export type QrCode = {
  id: number;
  code: string;
  cible_type: CibleQrCode;
  cible_id: number;
  statut: StatutQrCode;
  chemin_image?: string | null;
  image_chemin?: string | null;
  qr_image_chemin?: string | null;
  fichier_chemin?: string | null;
  image_url?: string | null;
  date_expiration?: string | null;
  date_revocation?: string | null;
  motif_revocation?: string | null;
  nombre_scans?: number;
  scans?: number;
  cible_nom?: string | null;
  cible_label?: string | null;
  cible_identifiant?: string | null;
  vehicule_immatriculation?: string | null;
  vehicule_marque?: string | null;
  vehicule_modele?: string | null;
  chauffeur_nom?: string | null;
  chauffeur_prenom?: string | null;
  proprietaire_nom?: string | null;
  proprietaire_prenom?: string | null;
  created_at: string;
  updated_at?: string;
};

export type ScanDocumentInfo = {
  id?: number;
  type_document_nom?: string;
  nom?: string;
  statut?: string;
  statut_effectif?: string;
  date_validite?: string | null;
};

export type ScanEntityInfo = {
  id?: number;
  identifiant?: string | null;
  immatriculation?: string | null;
  marque?: string | null;
  modele?: string | null;
  nom?: string | null;
  prenom?: string | null;
  telephone?: string | null;
  telephone_principal?: string | null;
  photo_chemin?: string | null;
  statut?: string | null;
  autorisation_circulation?: string | null;
  proprietaire_id?: number | null;
  chauffeur_id?: number | null;
  type_vehicule_id?: number | null;
  type_id?: number | null;
  type_vehicule_nom?: string | null;
  proprietaire?: Pick<ScanEntityInfo, "id" | "identifiant" | "nom" | "prenom"> | null;
  chauffeur?: Pick<ScanEntityInfo, "id" | "identifiant" | "nom" | "prenom"> | null;
};

export type QrCodeScanResult = {
  valide?: boolean;
  autorise?: boolean;
  statut?: StatutQrCode | string;
  statut_circulation?: StatutCirculationScan;
  alertes?: string[];
  code?: string;
  cible_type?: CibleQrCode;
  cible_id?: number;
  vehicule_id?: number | null;
  type_vehicule_id?: number | null;
  chauffeur_id?: number | null;
  proprietaire_id?: number | null;
  date_expiration?: string | null;
  date_revocation?: string | null;
  motif_revocation?: string | null;
  nombre_scans?: number;
  scans?: number;
  message?: string;
  qr_code?: Partial<QrCode>;
  cible?: ScanEntityInfo | null;
  vehicule?: ScanEntityInfo | null;
  chauffeur?: ScanEntityInfo | string | null;
  chauffeur_nom?: string | null;
  proprietaire?: ScanEntityInfo | string | null;
  proprietaire_nom?: string | null;
  photo_chemin?: string | null;
  immatriculation?: string | null;
  statut_documents?: string | null;
  documents_statut?: string | null;
  documents?: ScanDocumentInfo[];
  autorisation_circulation?: string | null;
};

export type QrConsultation = {
  id: number;
  commune_id?: number;
  qr_code_id: number;
  qr_code?: string | null;
  code?: string | null;
  cible_type: CibleQrCode;
  cible_id: number;
  profil?: string | null;
  categorie_service?: string | null;
  nom_service?: string | null;
  corps_controle_id?: number | null;
  corps_controle_nom?: string | null;
  unite_nom?: string | null;
  utilisateur_id?: number | null;
  utilisateur_nom?: string | null;
  utilisateur_prenom?: string | null;
  user_nom?: string | null;
  user_prenom?: string | null;
  agent_nom?: string | null;
  ip_address?: string | null;
  ip?: string | null;
  user_agent?: string | null;
  created_at: string;
  date_consultation?: string;
};

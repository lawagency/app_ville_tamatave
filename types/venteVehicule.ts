import type { Vehicule } from "./vehicule";

export const STATUTS_VENTE_VEHICULE = {
  en_vente: { label: "En vente", tone: "primary" },
  en_attente: { label: "En attente mairie", tone: "warning" },
  validee: { label: "Validée", tone: "success" },
  rejetee: { label: "Rejetée", tone: "danger" },
  annulee: { label: "Annulée", tone: "muted" },
} as const;

export type StatutVenteVehicule = keyof typeof STATUTS_VENTE_VEHICULE;

export type VenteVehicule = {
  id: number;
  vehicule_id: number;
  proprietaire_vendeur_id: number;
  nouveau_proprietaire_id: number | null;
  prix: number | string;
  notes: string | null;
  statut?: StatutVenteVehicule | null;
  statut_validation?: StatutVenteVehicule | null;
  date_mise_en_vente: string;
  date_acceptation?: string | null;
  date_validation: string | null;
  date_vente?: string | null;
  vehicule?: Vehicule | null;
  vehicule_identifiant?: string | null;
  vehicule_immatriculation?: string | null;
  vehicule_type?: string | null;
  vehicule_categorie?: string | null;
  vehicule_marque?: string | null;
  vehicule_modele?: string | null;
  vehicule_couleur?: string | null;
  vehicule_numero_chassis?: string | null;
  /** URL statique de la photo : `/storages/<photo_chemin>`. */
  vehicule_photo_url?: string | null;
  /** Date de la demande d'achat (acceptation de la vente). */
  date_demande?: string | null;
  ancien_proprietaire_id?: number | null;
  ancien_proprietaire_identifiant?: string | null;
  ancien_proprietaire_nom?: string | null;
  vendeur_identifiant?: string | null;
  vendeur_nom?: string | null;
  proprietaire_vendeur_nom?: string | null;
  acheteur_identifiant?: string | null;
  acheteur_nom?: string | null;
  nouveau_proprietaire_identifiant?: string | null;
  nouveau_proprietaire_nom?: string | null;
  /** Renvoyés par `GET /ventes-vehicules/mes-ventes/:id`. */
  est_vendeur?: boolean;
  est_acheteur?: boolean;
};

import { api } from "@/lib/api";
import { STATUTS_VENTE_VEHICULE, type StatutVenteVehicule, type VenteVehicule } from "@/types";

export type ApiList<T> = T[] | { data?: T[] };

export function listFromResponse<T>(response: ApiList<T>): T[] {
  return Array.isArray(response) ? response : (response.data ?? []);
}

export function chargerVentes(path: string) {
  return api<ApiList<VenteVehicule>>(path).then(listFromResponse);
}

export function statutVente(
  vente: VenteVehicule,
  fallback?: StatutVenteVehicule,
): StatutVenteVehicule | undefined {
  const statut = vente.statut ?? vente.statut_validation;
  return statut && statut in STATUTS_VENTE_VEHICULE ? statut : fallback;
}

export function ventesActivesParVehicule(ventes: VenteVehicule[]) {
  return ventes.reduce<Record<number, "en_vente" | "en_attente">>((resultat, vente) => {
    const statut = statutVente(vente);
    if (statut === "en_attente" || (statut === "en_vente" && !resultat[vente.vehicule_id])) {
      resultat[vente.vehicule_id] = statut;
    }
    return resultat;
  }, {});
}

export function codeVehiculeVente(vente: VenteVehicule) {
  return vente.vehicule?.identifiant ?? vente.vehicule_identifiant ?? null;
}

export function photoVehiculeVente(vente: VenteVehicule) {
  return vente.vehicule_photo_url ?? vente.vehicule?.photo_chemin ?? null;
}

export function immatriculationVente(vente: VenteVehicule) {
  return vente.vehicule_immatriculation ?? vente.vehicule?.immatriculation ?? null;
}

export function typeVehiculeVente(vente: VenteVehicule) {
  return vente.vehicule_type ?? vente.vehicule?.type_nom ?? null;
}

export function categorieVehiculeVente(vente: VenteVehicule) {
  return vente.vehicule_categorie ?? vente.vehicule?.categorie_nom ?? null;
}

export function marqueVehiculeVente(vente: VenteVehicule) {
  return vente.vehicule_marque ?? vente.vehicule?.marque ?? null;
}

export function modeleVehiculeVente(vente: VenteVehicule) {
  return vente.vehicule_modele ?? vente.vehicule?.modele ?? null;
}

export function couleurVehiculeVente(vente: VenteVehicule) {
  return vente.vehicule_couleur ?? vente.vehicule?.couleur ?? null;
}

export function chassisVehiculeVente(vente: VenteVehicule) {
  return vente.vehicule_numero_chassis ?? vente.vehicule?.numero_chassis ?? null;
}

/** Marque et modèle réunis, `null` si aucun des deux n'existe. */
export function marqueModeleVente(vente: VenteVehicule) {
  return [marqueVehiculeVente(vente), modeleVehiculeVente(vente)].filter(Boolean).join(" ") || null;
}

/** Titre d'une carte catalogue : marque et modèle, sinon type, sinon immatriculation. */
export function titreAnnonceVente(vente: VenteVehicule) {
  return (
    marqueModeleVente(vente) ??
    typeVehiculeVente(vente) ??
    immatriculationVente(vente) ??
    nomVehiculeVente(vente)
  );
}

/** Titre du détail : marque et modèle, sinon immatriculation, sinon code véhicule. */
export function titreDetailVente(vente: VenteVehicule) {
  return (
    marqueModeleVente(vente) ??
    immatriculationVente(vente) ??
    codeVehiculeVente(vente) ??
    nomVehiculeVente(vente)
  );
}

export function nomVehiculeVente(vente: VenteVehicule) {
  const vehicule = vente.vehicule;
  return (
    vehicule?.immatriculation ??
    vente.vehicule_immatriculation ??
    vehicule?.identifiant ??
    vente.vehicule_identifiant ??
    `Véhicule #${vente.vehicule_id}`
  );
}

export function descriptionVehiculeVente(vente: VenteVehicule) {
  return marqueModeleVente(vente) ?? codeVehiculeVente(vente) ?? null;
}

/** Valeurs textuelles du véhicule utilisées pour la recherche dans les annonces. */
export function detailsVehiculeVente(vente: VenteVehicule) {
  return [
    immatriculationVente(vente),
    codeVehiculeVente(vente),
    typeVehiculeVente(vente),
    categorieVehiculeVente(vente),
    marqueVehiculeVente(vente),
    modeleVehiculeVente(vente),
    couleurVehiculeVente(vente),
    chassisVehiculeVente(vente),
  ].filter((valeur): valeur is string => !!valeur);
}

export function nomVendeurVente(vente: VenteVehicule) {
  return (
    vente.vendeur_nom ??
    vente.proprietaire_vendeur_nom ??
    vente.ancien_proprietaire_nom ??
    vente.vendeur_identifiant ??
    vente.ancien_proprietaire_identifiant ??
    "—"
  );
}

export function idVendeurVente(vente: VenteVehicule) {
  return vente.ancien_proprietaire_id ?? vente.proprietaire_vendeur_id ?? null;
}

export function nomAcheteurVente(vente: VenteVehicule) {
  return vente.acheteur_nom ?? vente.nouveau_proprietaire_nom ?? vente.acheteur_identifiant ?? "—";
}

/** Propriétaire connecté : son identifiant (proprietaires.id) et son nom complet. */
export type ProprietaireConnecte = {
  id?: number | string | null;
  nom?: string | null;
};

const memeTexte = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

const nomVendeurBrut = (vente: VenteVehicule) =>
  vente.vendeur_nom ?? vente.proprietaire_vendeur_nom ?? vente.ancien_proprietaire_nom ?? null;

const nomAcheteurBrut = (vente: VenteVehicule) =>
  vente.acheteur_nom ?? vente.nouveau_proprietaire_nom ?? null;

/** Le vendeur est-il le propriétaire connecté ? Identifiant d'abord, nom exact sinon. */
export function estVendeurConnecte(vente: VenteVehicule, moi?: ProprietaireConnecte | null) {
  if (!moi) return false;
  const id = idVendeurVente(vente);
  if (id != null && moi.id != null && moi.id !== "") return Number(id) === Number(moi.id);
  return memeTexte(nomVendeurBrut(vente), moi.nom);
}

/** L'acheteur est-il le propriétaire connecté ? Identifiant d'abord, nom exact sinon. */
export function estAcheteurConnecte(vente: VenteVehicule, moi?: ProprietaireConnecte | null) {
  if (!moi) return false;
  const id = vente.nouveau_proprietaire_id;
  if (id != null && moi.id != null && moi.id !== "") return Number(id) === Number(moi.id);
  return memeTexte(nomAcheteurBrut(vente), moi.nom);
}

/** Nom du vendeur affiché : « Moi-même » si c'est le propriétaire connecté. */
export function vendeurAffiche(vente: VenteVehicule, moi?: ProprietaireConnecte | null) {
  if (estVendeurConnecte(vente, moi)) return "Moi-même";
  return (
    nomVendeurBrut(vente) ??
    vente.vendeur_identifiant ??
    vente.ancien_proprietaire_identifiant ??
    "Non renseigné"
  );
}

/** Nom de l'acheteur affiché, « Moi-même » si c'est le connecté, `null` sans acheteur. */
export function acheteurAffiche(vente: VenteVehicule, moi?: ProprietaireConnecte | null) {
  if (estAcheteurConnecte(vente, moi)) return "Moi-même";
  return (
    nomAcheteurBrut(vente) ??
    vente.acheteur_identifiant ??
    vente.nouveau_proprietaire_identifiant ??
    null
  );
}

/** Type, catégorie, couleur : seulement les valeurs présentes dans les données. */
export function caracteristiquesVehiculeVente(vente: VenteVehicule) {
  return [typeVehiculeVente(vente), categorieVehiculeVente(vente), couleurVehiculeVente(vente)].filter(
    Boolean,
  ) as string[];
}

export function prixVente(vente: VenteVehicule) {
  const prix = Number(vente.prix);
  return Number.isFinite(prix) ? `${new Intl.NumberFormat("fr-FR").format(prix)} Ar` : "—";
}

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
  const vehicule = vente.vehicule;
  return (
    [vehicule?.marque ?? vente.vehicule_marque, vehicule?.modele ?? vente.vehicule_modele]
      .filter(Boolean)
      .join(" ") ||
    vehicule?.identifiant ||
    vente.vehicule_identifiant ||
    null
  );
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
  return vente.proprietaire_vendeur_id ?? vente.ancien_proprietaire_id ?? null;
}

export function nomAcheteurVente(vente: VenteVehicule) {
  return vente.acheteur_nom ?? vente.nouveau_proprietaire_nom ?? vente.acheteur_identifiant ?? "—";
}

export function prixVente(vente: VenteVehicule) {
  const prix = Number(vente.prix);
  return Number.isFinite(prix) ? `${new Intl.NumberFormat("fr-FR").format(prix)} Ar` : "—";
}

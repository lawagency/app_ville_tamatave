import type { Metadata } from "next";
import ProprietaireAccueilClient from "./ProprietaireAccueilClient";

export const metadata: Metadata = {
  title: "Espace Propriétaire - Ville de Toamasina",
  description: "Suivez vos véhicules, documents et contrôles sur la plateforme des propriétaires",
};

export default function ProprietaireAccueil() {
  return <ProprietaireAccueilClient />;
}
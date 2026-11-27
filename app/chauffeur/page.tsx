import type { Metadata } from "next";
import ChauffeurAccueilClient from "./ChauffeurAccueilClient";

export const metadata: Metadata = {
  title: "Espace Chauffeur - Ville de Toamasina",
  description: "Suivez votre dossier, vos véhicules et vos contrôles sur la plateforme des chauffeurs",
};

export default function ChauffeurAccueil() {
  return <ChauffeurAccueilClient />;
}
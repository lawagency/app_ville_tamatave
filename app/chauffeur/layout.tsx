import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Espace Chauffeur - Ville de Toamasina",
  description: "Suivez votre dossier, vos véhicules et vos contrôles sur la plateforme des chauffeurs",
};

import ChauffeurLayoutClient from "./ChauffeurLayoutClient";

export default function ChauffeurLayout({ children }: { children: React.ReactNode }) {
  return <ChauffeurLayoutClient>{children}</ChauffeurLayoutClient>;
}
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Espace Propriétaire - Ville de Toamasina",
  description: "Suivez vos véhicules, documents et contrôles sur la plateforme des propriétaires",
};

import ProprietaireLayoutClient from "./ProprietaireLayoutClient";

export default function ProprietaireLayout({ children }: { children: React.ReactNode }) {
  return <ProprietaireLayoutClient>{children}</ProprietaireLayoutClient>;
}
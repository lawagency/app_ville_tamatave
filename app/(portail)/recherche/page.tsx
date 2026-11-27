import type { Metadata } from "next";
import RechercheClient from "./RechercheClient";

export const metadata: Metadata = {
  title: "Recherche véhicule / chauffeur - Portail des Transports Urbains",
  description: "Recherchez un véhicule, un chauffeur ou un propriétaire par immatriculation, nom ou matricule",
};

export default function PortailRecherchePage() {
  return <RechercheClient />;
}
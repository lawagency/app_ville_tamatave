import type { Metadata } from "next";
import PortailAccueilClient from "./PortailAccueilClient";

export const metadata: Metadata = {
  title: "Portail des Transports Urbains - Ville de Toamasina",
  description: "Vérifiez la régularité des véhicules de transport, chauffeurs et autorisations de circulation sur la commune de Toamasina",
};

export default function PortailAccueilPage() {
  return <PortailAccueilClient />;
}
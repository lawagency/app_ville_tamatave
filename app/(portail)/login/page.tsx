import type { Metadata } from "next";
import LoginClient from "./LoginClient";

export const metadata: Metadata = {
  title: "Connexion - Portail des Transports Urbains",
  description: "Accédez à votre espace propriétaire, chauffeur ou agent de contrôle",
};

export default function PortailLoginPage() {
  return <LoginClient />;
}
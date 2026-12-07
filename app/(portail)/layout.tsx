import type { Metadata } from "next";
import { Suspense } from "react";
import BottomNavigation from "@/components/portail/BottomNavigation";
import PortailLayoutClient from "./PortailLayoutClient";

export const metadata: Metadata = {
  title: "Portail des Transports Urbains - Ville de Toamasina",
  description: "Vérifiez la régularité des véhicules de transport, chauffeurs et autorisations de circulation sur la commune de Toamasina",
};

export default function PortailPublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center" />}>
      <>
        <PortailLayoutClient>{children}</PortailLayoutClient>
        <BottomNavigation />
      </>
    </Suspense>
  );
}
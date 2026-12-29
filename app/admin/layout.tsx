"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores";

/** Seuls ces rôles peuvent rester dans l'administration. */
const ROLES_ADMIN = new Set(["super_admin", "administrateur_general"]);

/**
 * Garde d'accès côté client à tout l'espace /admin.
 * Tout utilisateur connecté dont le rôle n'est pas administrateur est renvoyé
 * vers son espace terrain. La sécurité réelle des données reste portée par l'API.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);

  useEffect(() => {
    useAuthStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!hydrated || !token || !user) return;
    if (!ROLES_ADMIN.has(user.role)) router.replace("/agent/profil");
  }, [hydrated, token, user, router]);

  // Évite d'afficher brièvement l'interface d'administration avant la redirection.
  const nonAdmin = hydrated && !!token && !!user && !ROLES_ADMIN.has(user.role);
  if (nonAdmin) return null;

  return <>{children}</>;
}

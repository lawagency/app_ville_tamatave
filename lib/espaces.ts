import {
  ESPACES,
  ESPACE_CHAUFFEUR,
  ESPACE_PROPRIETAIRE,
  ESPACE_TERRAIN,
  modulesDuLien,
  type Espace,
  type NavLink,
} from "@/lib/espaces.base";
import { useAuthStore } from "@/stores";
import type { Permissions, SessionUser } from "@/types";

export {
  ESPACES,
  ESPACE_CHAUFFEUR,
  ESPACE_PROPRIETAIRE,
  ESPACE_TERRAIN,
  modulesDuLien,
};
export type { Espace, NavLink };

export function peutFaire(user: SessionUser | null, module: string, action: string) {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return user.permissions?.[module]?.[action] === true;
}

export function peutVoir(user: SessionUser | null, module: string) {
  return peutFaire(user, module, "voir");
}

/** Espaces accessibles, avec seulement les liens autorisés. */
export function espacesDe(user: SessionUser | null): Espace[] {
  const lienVisible = (l: NavLink) => modulesDuLien(l).some((m) => peutVoir(user, m));
  return ESPACES.map((espace) => {
    if (!espace.links.some(lienVisible)) return null;
    return { ...espace, links: espace.links.filter((l) => !l.module || lienVisible(l)) };
  }).filter((e): e is Espace => e !== null);
}

/** Modules de permission d'un espace, dans l'ordre du menu. */
export const modulesDeLEspace = (espace: Espace) => espace.links.flatMap(modulesDuLien);

/** Nombre de permissions accordées (actions actives). */
export function countPermissions(p: Permissions | undefined) {
  return Object.values(p ?? {}).reduce(
    (n, actions) => n + Object.values(actions).filter(Boolean).length,
    0,
  );
}

const MODULES_TERRAIN = new Set(["controles", "vehicules", "vehicules_voles", "qr_codes"]);

/** Espaces ouverts par un jeu de permissions (au moins un module de l'espace en `voir`). */
export function espacesDesPermissions(permissions: Permissions | undefined) {
  const ouverts = ESPACES.filter((e) => {
    const modules = modulesDeLEspace(e).filter((m) => !(e.id === "gestion" && MODULES_TERRAIN.has(m)));
    return modules.some((m) => permissions?.[m]?.voir);
  });
  if (modulesDeLEspace(ESPACE_TERRAIN).some((m) => permissions?.[m]?.voir)) {
    ouverts.push(ESPACE_TERRAIN);
  }
  if (modulesDeLEspace(ESPACE_PROPRIETAIRE).some((m) => permissions?.[m]?.voir)) {
    ouverts.push(ESPACE_PROPRIETAIRE);
  }
  if (modulesDeLEspace(ESPACE_CHAUFFEUR).some((m) => permissions?.[m]?.voir)) {
    ouverts.push(ESPACE_CHAUFFEUR);
  }
  return ouverts;
}

export function accueilDe(espace: Espace) {
  return espace.links[0].href;
}

export function espaceDuChemin(espaces: Espace[], pathname: string) {
  return espaces.find((e) => e.links.some((l) => pathname.startsWith(l.href)));
}

export function useEspaces() {
  const user = useAuthStore((s) => s.user);
  return espacesDe(user);
}

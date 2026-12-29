import { ESPACES, ESPACE_PROPRIETAIRE, ESPACE_TERRAIN, type Espace } from "@/lib/espaces";

/**
 * Groupes affichés dans la matrice des permissions (page Rôles).
 * 100% paramétrable côté front : on regroupe les modules par "Espace".
 * NB: la structure réelle des droits reste le JSONB `permissions` renvoyé par l'API.
 */

export const ESPACE_CHAUFFEUR: Espace = {
  id: "chauffeur" as Espace["id"],
  titre: "Espace chauffeur",
  description: "Ce que le chauffeur consulte depuis son espace.",
  icon: ESPACE_PROPRIETAIRE.icon,
  couleur: {
    tuile: "bg-secondary text-white",
    douce: "bg-secondary/10 text-secondary",
    texte: "text-secondary",
    survol: "hover:border-secondary",
  },
  links: [
    { href: "/chauffeur/espace/profil", label: "Mon profil", icon: ESPACE_PROPRIETAIRE.icon, module: "mon_profil", masquerNavigation: true },
    { href: "/chauffeur/espace/vehicule", label: "Mon véhicule", icon: ESPACE_PROPRIETAIRE.icon, module: "mon_vehicule", masquerNavigation: true },
    { href: "/chauffeur/espace/documents", label: "Mes documents", icon: ESPACE_PROPRIETAIRE.icon, module: "mes_documents_chauffeur", masquerNavigation: true },
  ],
};

const baseAdmin = ESPACES.find((e) => e.id === "administration")!;
const ADMINISTRATION: Espace = {
  ...baseAdmin,
  description: "Comptes utilisateurs, rôles, unités, informations de la mairie, journal et paramètres.",
  links: [
    ...baseAdmin.links,
    { href: "/admin/configuration", label: "Types de documents", icon: baseAdmin.icon, module: "types_documents", masquerNavigation: true },
    { href: "/admin/configuration", label: "Sous-types de documents", icon: baseAdmin.icon, module: "types_documents_sous_types", masquerNavigation: true },
    { href: "/admin/configuration", label: "Types de véhicules", icon: baseAdmin.icon, module: "types_vehicules", masquerNavigation: true },
    { href: "/admin/configuration", label: "Catégories de véhicules", icon: baseAdmin.icon, module: "categories_vehicules", masquerNavigation: true },
    { href: "/admin/configuration", label: "Types de chauffeurs", icon: baseAdmin.icon, module: "types_chauffeurs", masquerNavigation: true },
    { href: "/admin/configuration/anomalies", label: "Motifs d'anomalies", icon: baseAdmin.icon, module: "motifs_anomalies", masquerNavigation: true },
    { href: "/admin/autorisation-circulation", label: "Paramètres d'autorisation de circulation", icon: baseAdmin.icon, module: "parametres_autorisation_circulation", masquerNavigation: true },
    { href: "/admin/parametres/alertes", label: "Paramètres des alertes", icon: baseAdmin.icon, module: "parametres_alertes", masquerNavigation: true },
  ],
};

const GESTION_QUOTIDIENNE: Espace = {
  ...ESPACES.find((e) => e.id === "gestion")!,
  titre: "Gestion quotidienne",
  description: "Propriétaires, chauffeurs, véhicules, documents, ventes, QR codes et alertes.",
  links: [
    { href: "/admin/proprietaires", label: "Propriétaires", icon: ESPACE_PROPRIETAIRE.icon, module: "proprietaires", masquerNavigation: true },
    { href: "/admin/chauffeurs", label: "Chauffeurs", icon: ESPACE_PROPRIETAIRE.icon, module: "chauffeurs", masquerNavigation: true },
    { href: "/admin/vehicules", label: "Véhicules", icon: ESPACE_PROPRIETAIRE.icon, module: "vehicules", masquerNavigation: true },
    { href: "/admin/documents", label: "Documents", icon: ESPACE_PROPRIETAIRE.icon, module: "documents", masquerNavigation: true },
    { href: "/admin/vehicules", label: "Ventes de véhicules (mairie)", icon: ESPACE_PROPRIETAIRE.icon, module: "ventes_vehicules", masquerNavigation: true },
    { href: "/admin/qr-codes", label: "QR codes", icon: ESPACE_PROPRIETAIRE.icon, module: "qr_codes", masquerNavigation: true },
    { href: "/admin/dashboard", label: "Alertes et notifications", icon: ESPACE_PROPRIETAIRE.icon, module: "alertes", masquerNavigation: true },
    { href: "/admin/dashboard", label: "Lecture des alertes", icon: ESPACE_PROPRIETAIRE.icon, module: "mes_alertes", masquerNavigation: true },
  ],
};

const TERRAIN: Espace = {
  ...ESPACE_TERRAIN,
  links: [
    { href: "/admin/controles", label: "Contrôles", icon: ESPACE_TERRAIN.icon, module: "controles", masquerNavigation: true },
    { href: "/admin/vehicules", label: "Véhicules volés", icon: ESPACE_TERRAIN.icon, module: "vehicules_voles", masquerNavigation: true },
    { href: "/admin/vehicules", label: "Véhicules", icon: ESPACE_TERRAIN.icon, module: "vehicules", masquerNavigation: true },
  ],
};

/** Ordre demandé : administration, gestion quotidienne, espace propriétaire, espace chauffeur, espace terrain. */
export const ESPACES_PERMISSIONS: Espace[] = [
  ADMINISTRATION,
  GESTION_QUOTIDIENNE,
  ESPACE_PROPRIETAIRE,
  ESPACE_CHAUFFEUR,
  TERRAIN,
];

/** Libellé affiché pour un module dans la matrice (surcharge contextuelle). */
export const LIBELLES_MODULES: Partial<Record<string, string>> = {
  vehicules: "Véhicules (Recherche / Signalement)",
  ventes_vehicules: "Ventes de véhicules",
};

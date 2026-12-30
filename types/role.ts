/* Exemple : { users: { voir: true, creer: false } } */
export type Permissions = Record<string, Record<string, boolean>>;

export type Role = {
  id: number;
  code: string;
  nom: string;
  description: string | null;
  permissions: Permissions;
  actif: boolean;
  est_systeme?: boolean;
};

/** Modules protégés par l'API (`@Permissions('<module>.<action>')`). */
export const MODULES = {
  users: "Utilisateurs",
  roles: "Rôles",
  communes: "Infos mairie",
  identifiants: "Format des identifiants",
  unites: "Unités de contrôle",
  categories: "Catégories de services",
  proprietaires: "Propriétaires",
  chauffeurs: "Chauffeurs",
  vehicules: "Véhicules",
  vehicules_voles: "Véhicules volés",
  documents: "Documents",
  qr_codes: "QR codes",
  controles: "Contrôles",
  types_documents: "Types de documents",
  types_documents_sous_types: "Sous-types de documents",
  types_vehicules: "Types de véhicules",
  categories_vehicules: "Catégories de véhicules",
  types_chauffeurs: "Types de chauffeurs",
  parametres_autorisation_circulation: "Paramètres d'autorisation de circulation",
  parametres_alertes: "Paramètres des alertes",
  journal: "Journal d'activité",
  // Espace propriétaire
  mes_chauffeurs: "Mes chauffeurs",
  mes_vehicules: "Mes véhicules",
  mes_documents: "Mes documents",
  mes_controles: "Mes contrôles",
  mes_ventes: "Ventes de véhicules",
  ventes_vehicules: "Ventes de véhicules (mairie)",
  alertes: "Alertes et notifications",
  mes_alertes: "Lecture des alertes",
  // Espace chauffeur
  mon_profil: "Mon profil",
  mon_vehicule: "Mon véhicule",
  mes_documents_chauffeur: "Mes documents",
};

/** Modules de l'espace propriétaire : accordés au rôle `proprietaire`, pas à la mairie. */
export const MODULES_ESPACE_PROPRIETAIRE: string[] = [
  "mes_chauffeurs",
  "mes_vehicules",
  "mes_documents",
  "mes_controles",
  "mes_ventes",
];

/** Modules de l'espace chauffeur. */
export const MODULES_ESPACE_CHAUFFEUR: string[] = ["mon_profil", "mon_vehicule", "mes_documents_chauffeur"];

/** Modules de l'espace terrain : accordés aux agents de contrôle (police). */
export const MODULES_ESPACE_TERRAIN: string[] = ["controles", "vehicules", "vehicules_voles", "qr_codes"];

export const ACTIONS = {
  voir: "Voir",
  creer: "Créer",
  modifier: "Modifier",
  supprimer: "Supprimer",
  blacklister: "Liste noire",
  signaler_vol: "Signaler un vol",
  valider: "Valider",
  traiter: "Traiter",
  gerer: "Gérer",
};

type ModuleCode = keyof typeof MODULES;
type ActionCode = keyof typeof ACTIONS;

const ACTIONS_DE_BASE: ActionCode[] = ["voir", "creer", "modifier", "supprimer"];

/** Modules dont les actions diffèrent des quatre de base. */
const ACTIONS_SPECIFIQUES: Partial<Record<ModuleCode, ActionCode[]>> = {
  // Lecture seule
  journal: ["voir"],
  mon_profil: ["voir"],
  mon_vehicule: ["voir"],
  mes_documents_chauffeur: ["voir"],
  mes_controles: ["voir"],
  // Mise sur liste noire / retrait (`chauffeurs.blacklister`)
  chauffeurs: [...ACTIONS_DE_BASE, "blacklister"],
  // Recherche / signalement de vol depuis l'espace terrain
  vehicules: [...ACTIONS_DE_BASE, "signaler_vol"],
  vehicules_voles: ["voir"],
  // Le propriétaire ne supprime pas un véhicule : la mairie le radie
  mes_vehicules: ["voir", "creer", "modifier"],
  // Le propriétaire peut consulter et envoyer des pièces, mais pas les valider ni les supprimer.
  mes_documents: ["voir", "creer"],
  mes_ventes: ["voir", "creer", "modifier"],
  ventes_vehicules: ["voir", "creer", "modifier", "valider", "supprimer"],
  alertes: ["voir", "creer", "traiter", "supprimer", "gerer"],
  mes_alertes: ["voir", "modifier"],
  parametres_alertes: ["voir", "creer", "modifier", "supprimer"],
};

/** Actions qu'on peut accorder sur ce module. */
export const actionsDuModule = (module: string): ActionCode[] =>
  ACTIONS_SPECIFIQUES[module as ModuleCode] ?? ACTIONS_DE_BASE;

const totalDe = (modules: string[]) => modules.reduce((n, m) => n + actionsDuModule(m).length, 0);

/** Nombre total de permissions possibles dans l'administration. */
export const TOTAL_PERMISSIONS = totalDe(
  Object.keys(MODULES).filter((m) => !MODULES_ESPACE_PROPRIETAIRE.includes(m) && !MODULES_ESPACE_CHAUFFEUR.includes(m)),
);

/** Nombre total de permissions possibles dans l'espace propriétaire. */
export const TOTAL_PERMISSIONS_PROPRIETAIRE = totalDe(MODULES_ESPACE_PROPRIETAIRE);

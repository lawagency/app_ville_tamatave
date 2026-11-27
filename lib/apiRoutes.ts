// lib/apiRoutes.ts
// Toutes les routes du backend NestJS, regroupées au même endroit.
// Les routes avec :id sont des fonctions. Les méthodes HTTP sont indiquées en commentaire.

// RACINE ET SANTÉ
// src/app.controller.ts et src/health/health.controller.ts
export const appRoutes = {
  racine: '/', // GET
};

export const healthRoutes = {
  ping: '/health', // GET
};

// AUTHENTIFICATION
// src/auth/auth.controller.ts
export const authRoutes = {
  login: '/auth/login', // POST
  agent: '/auth/agent', // POST
  moi: '/auth/moi', // GET
  inscription: '/auth/inscription', // POST
};

// ALERTES
// src/alertes/alertes.controller.ts
export const alertesRoutes = {
  list: '/alertes', // GET, POST
  nonLues: '/alertes/non-lues', // GET
  mesAlertes: '/alertes/mes-alertes', // GET
  mesAlertesLireToutes: '/alertes/mes-alertes/lire-toutes', // PATCH
  detail: (id: number) => `/alertes/${id}`, // GET, DELETE
  lire: (id: number) => `/alertes/${id}/lire`, // PATCH
  traiter: (id: number) => `/alertes/${id}/traiter`, // PATCH
  verifier: '/alertes/verifier', // POST
  verifierDocuments: '/alertes/verifier/documents', // POST
  verifierVehiculesSansChauffeur: '/alertes/verifier/vehicules-sans-chauffeur', // POST
  verifierChauffeursSansAffectation: '/alertes/verifier/chauffeurs-sans-affectation', // POST
  verifierDossiersIncomplets: '/alertes/verifier/dossiers-incomplets', // POST
};

// PARAMÈTRES DES ALERTES
// src/alertes/alertes.controller.ts (même contrôleur, préfixe alertes/parametres)
export const parametresAlertesRoutes = {
  list: '/alertes/parametres', // GET, POST
  detail: (id: number) => `/alertes/parametres/${id}`, // GET, PATCH, DELETE
};

// PARAMÈTRES IDENTIFIANTS
// src/parametres-indentifiants/parametres-indentifiants.controller.ts
export const parametresIndentifiantsRoutes = {
  list: '/parametres-indentifiants', // GET, POST
  prochain: (cible: string) => `/parametres-indentifiants/prochain/${cible}`, // GET
  detail: (id: number) => `/parametres-indentifiants/${id}`, // GET, PATCH, DELETE
};

// PARAMÈTRES D'AUTORISATION DE CIRCULATION
// src/parametres-autorisation-circulation/parametres-autorisation-circulation.controller.ts
export const parametresAutorisationCirculationRoutes = {
  list: '/parametres-autorisation-circulation', // GET, POST
  evaluer: '/parametres-autorisation-circulation/evaluer', // POST
  detail: (id: number) => `/parametres-autorisation-circulation/${id}`, // GET, PATCH, DELETE
};

// CATÉGORIES DE SERVICES
// src/categories-services/categories-services.controller.ts
export const categoriesServicesRoutes = {
  list: '/categories-services', // GET, POST
  detail: (id: number) => `/categories-services/${id}`, // GET, PATCH, DELETE
};

// CATÉGORIES DE VÉHICULES
// src/categories-vehicules/categories-vehicules.controller.ts
export const categoriesVehiculesRoutes = {
  list: '/categories-vehicules', // GET, POST
  detail: (id: number) => `/categories-vehicules/${id}`, // GET, PATCH, DELETE
};

// COMMUNES
// src/communes/communes.controller.ts
export const communesRoutes = {
  list: '/communes', // GET, POST
  detail: (id: number) => `/communes/${id}`, // GET, PATCH, DELETE
};

// CHAUFFEURS
// src/chauffeurs/chauffeurs.controller.ts
export const chauffeursRoutes = {
  // Espace du chauffeur connecté
  moi: '/chauffeurs/moi', // GET, PATCH
  moiPhoto: '/chauffeurs/moi/photo', // POST
  // Espace du propriétaire (ses chauffeurs)
  mesChauffeurs: '/chauffeurs/mes-chauffeurs', // GET, POST
  mesChauffeursTypes: '/chauffeurs/mes-chauffeurs/types', // GET
  mesChauffeursDetail: (id: number) => `/chauffeurs/mes-chauffeurs/${id}`, // GET, PATCH, DELETE
  mesChauffeursPhoto: (id: number) => `/chauffeurs/mes-chauffeurs/${id}/photo`, // POST
  // Administration
  list: '/chauffeurs', // GET, POST
  detail: (id: number) => `/chauffeurs/${id}`, // GET, PATCH, DELETE
  historique: (id: number) => `/chauffeurs/${id}/historique`, // GET
  photo: (id: number) => `/chauffeurs/${id}/photo`, // POST
  blacklist: (id: number) => `/chauffeurs/${id}/blacklist`, // POST, DELETE
};

// CONTRÔLES
// src/controles/controles.controller.ts
export const controlesRoutes = {
  list: '/controles', // GET, POST
  sync: '/controles/sync', // POST
  detail: (id: number) => `/controles/${id}`, // GET, PATCH, DELETE
};

// DOCUMENTS
// src/documents/documents.controller.ts
export const documentsRoutes = {
  list: '/documents', // GET, POST
  upload: '/documents/upload', // POST
  // Espace du propriétaire
  mesDocuments: '/documents/mes-documents', // GET, POST
  mesDocumentsUpload: '/documents/mes-documents/upload', // POST
  mesDocumentsTypes: '/documents/mes-documents/types', // GET
  mesDocumentsSousTypes: '/documents/mes-documents/sous-types', // GET
  mesDocumentsChauffeur: '/documents/mes-documents-chauffeur', // GET
  mesChauffeurDocuments: (chauffeurId: number) =>
    `/documents/mes-chauffeurs/${chauffeurId}/documents`, // GET
  // Historique
  historiqueListe: '/documents/historique', // GET
  historiqueEntite: (entityType: string, entityId: number) =>
    `/documents/historique/${entityType}/${entityId}`, // GET
  // Un document
  detail: (id: number) => `/documents/${id}`, // GET, PATCH, DELETE
  valider: (id: number) => `/documents/${id}/valider`, // PATCH
  rejeter: (id: number) => `/documents/${id}/rejeter`, // PATCH
  telecharger: (id: number) => `/documents/${id}/telecharger`, // GET
  pdf: (id: number) => `/documents/${id}/pdf`, // POST
  historique: (id: number) => `/documents/${id}/historique`, // GET
};

// JOURNAL D'ACTIVITÉS
// src/journal-activites/journal-activites.controller.ts
export const journalActivitesRoutes = {
  list: '/journal-activites', // GET
};

// PORTAIL PUBLIC
// src/portail/portail.controller.ts
export const portailRoutes = {
  recherche: '/portail/recherche', // GET
};

// PROPRIÉTAIRES
// src/proprietaires/proprietaires.controller.ts
export const proprietairesRoutes = {
  list: '/proprietaires', // GET, POST
  moi: '/proprietaires/moi', // GET, PATCH
  moiPhoto: '/proprietaires/moi/photo', // POST
  photo: (id: number) => `/proprietaires/${id}/photo`, // POST
  historique: (id: number) => `/proprietaires/${id}/historique`, // GET
  detail: (id: number) => `/proprietaires/${id}`, // GET, PATCH, DELETE
};

// QR CODES
// src/qr-codes/qr-codes.controller.ts
export const qrCodesRoutes = {
  list: '/qr-codes', // GET, POST
  consultations: '/qr-codes/consultations', // GET
  scan: (code: string) => `/qr-codes/scan/${code}`, // GET
  revoke: (id: number) => `/qr-codes/${id}/revoke`, // PATCH
};

// RÔLES
// src/roles/roles.controller.ts
export const rolesRoutes = {
  list: '/roles', // GET, POST
  detail: (id: number) => `/roles/${id}`, // GET, PATCH, DELETE
};

// TYPES DE CHAUFFEURS
// src/types-chauffeurs/types-chauffeurs.controller.ts
export const typesChauffeursRoutes = {
  list: '/types-chauffeurs', // GET, POST
  detail: (id: number) => `/types-chauffeurs/${id}`, // GET, PATCH, DELETE
};

// TYPES DE DOCUMENTS
// src/types-documents/types-documents.controller.ts
export const typesDocumentsRoutes = {
  list: '/types-documents', // GET, POST
  detail: (id: number) => `/types-documents/${id}`, // GET, PATCH, DELETE
};

// SOUS-TYPES DE DOCUMENTS
// src/types-documents-sous-types/types-documents-sous-types.controller.ts
export const typesDocumentsSousTypesRoutes = {
  list: '/types-documents-sous-types', // GET, POST
  detail: (id: number) => `/types-documents-sous-types/${id}`, // GET, PATCH, DELETE
};

// TYPES DE VÉHICULES
// src/types-vehicules/types-vehicules.controller.ts
export const typesVehiculesRoutes = {
  list: '/types-vehicules', // GET, POST
  detail: (id: number) => `/types-vehicules/${id}`, // GET, PATCH, DELETE
};

// UNITÉS DE CONTRÔLE
// src/unites-controle/unites-controle.controller.ts
export const unitesControleRoutes = {
  list: '/unites-controle', // GET, POST
  detail: (id: number) => `/unites-controle/${id}`, // GET, PATCH, DELETE
};

// UTILISATEURS
// src/users/users.controller.ts
export const usersRoutes = {
  list: '/users', // GET, POST
  detail: (id: number) => `/users/${id}`, // GET, PATCH, DELETE
};

// VÉHICULES
// src/vehicules/vehicules.controller.ts
export const vehiculesRoutes = {
  // Espace du véhicule connecté
  moi: '/vehicules/moi', // GET
  // Espace du propriétaire (ses véhicules)
  mesVehicules: '/vehicules/mes-vehicules', // GET, POST
  mesVehiculesOptions: '/vehicules/mes-vehicules/options', // GET
  mesVehiculesDetail: (id: number) => `/vehicules/mes-vehicules/${id}`, // GET, PATCH
  mesVehiculesPhoto: (id: number) => `/vehicules/mes-vehicules/${id}/photo`, // POST
  mesVehiculesChauffeur: (id: number) => `/vehicules/mes-vehicules/${id}/chauffeur`, // POST, DELETE
  // Administration
  options: '/vehicules/options', // GET
  list: '/vehicules', // GET, POST
  detail: (id: number) => `/vehicules/${id}`, // GET, PATCH, DELETE
  historique: (id: number) => `/vehicules/${id}/historique`, // GET
  proprietes: (id: number) => `/vehicules/${id}/proprietes`, // GET
  attributions: (id: number) => `/vehicules/${id}/attributions`, // GET
  photo: (id: number) => `/vehicules/${id}/photo`, // POST
  proprietaire: (id: number) => `/vehicules/${id}/proprietaire`, // POST
  chauffeur: (id: number) => `/vehicules/${id}/chauffeur`, // POST, DELETE
};

// VENTES DE VÉHICULES
// src/ventes-vehicules/ventes-vehicules.controller.ts
export const ventesVehiculesRoutes = {
  list: '/ventes-vehicules', // GET, POST
  options: '/ventes-vehicules/options', // GET
  mesVentes: '/ventes-vehicules/mes-ventes', // GET
  mesVentesDetail: (id: number) => `/ventes-vehicules/mes-ventes/${id}`, // GET
  mesAchats: '/ventes-vehicules/mes-achats', // GET
  miseEnVente: '/ventes-vehicules/mise-en-vente', // POST
  detail: (id: number) => `/ventes-vehicules/${id}`, // GET, PATCH, DELETE
  accepter: (id: number) => `/ventes-vehicules/${id}/accepter`, // POST
  annuler: (id: number) => `/ventes-vehicules/${id}/annuler`, // POST
  valider: (id: number) => `/ventes-vehicules/${id}/valider`, // PATCH
};

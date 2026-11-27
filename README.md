# app_ville_tamatave

Application de gestion administrative de la ville de Toamasina, destinée au suivi des chauffeurs, propriétaires et véhicules.
Elle centralise notamment leurs documents administratifs et propose des espaces adaptés à l’administration, aux chauffeurs et aux propriétaires.

## Fonctionnalités

- Gestion des fiches de chauffeurs, propriétaires et véhicules, avec pages de détail.
- Registre administratif des documents et formulaire de création/modification.
- Création d’un document associé à un chauffeur, un propriétaire ou un véhicule; les types proposés sont filtrés selon la cible.
- Chargement des listes et des données depuis l’API backend configurée.
- Préremplissage du numéro pour les types d’identité à partir du champ `cin` du chauffeur/propriétaire et, pour une carte grise, à partir de l’immatriculation du véhicule.
- Import de documents depuis l’interface. La route actuelle renvoie une réponse simulée et ne sauvegarde pas encore réellement les fichiers.
- Route de génération PDF présente, mais la génération et la récupération du document sont encore simulées.
- Espaces chauffeur et propriétaire : profil, documents, véhicules et, pour le propriétaire, gestion des chauffeurs.
- Administration : tableau de bord, contrôles, configuration, utilisateurs, rôles, paramètres et journal.

## Technologies

- Next.js 16 et React 19
- Tailwind CSS 4
- Zustand
- lucide-react
- TypeScript, ESLint et Prettier

Le projet utilise une API backend externe pour les données et l’authentification. Aucun ORM ou client de base de données n’est déclaré dans les dépendances de cette application frontend.

## Structure

```text
app/
├── page.tsx
├── admin/
│   ├── page.tsx
│   └── (connecte)/
│       ├── espaces/page.tsx
│       └── (espace)/
│           ├── (administration)/
│           │   ├── journal/page.tsx
│           │   ├── parametres/page.tsx
│           │   ├── roles/page.tsx
│           │   ├── unites-controle/page.tsx
│           │   └── utilisateurs/page.tsx
│           └── (gestion)/
│               ├── chauffeurs/page.tsx et [id]/page.tsx
│               ├── configuration/page.tsx
│               ├── controles/page.tsx
│               ├── dashboard/page.tsx
│               ├── documents/page.tsx
│               ├── proprietaires/page.tsx et [id]/page.tsx
│               └── vehicules/page.tsx et [id]/page.tsx
├── chauffeur/
│   ├── page.tsx
│   ├── login/page.tsx
│   ├── compte-non-actif/page.tsx
│   └── espace/
│       ├── page.tsx
│       ├── profil/page.tsx
│       ├── documents/page.tsx
│       └── vehicules/page.tsx
├── proprietaire/
│   ├── page.tsx
│   ├── login/page.tsx
│   ├── inscription/page.tsx
│   ├── compte-non-actif/page.tsx
│   └── espace/
│       ├── page.tsx
│       ├── profil/page.tsx
│       ├── documents/page.tsx
│       ├── chauffeurs/page.tsx et chauffeurs/[id]/page.tsx
│       └── vehicules/page.tsx et vehicules/[id]/page.tsx
└── api/documents/
    ├── upload/route.ts
    └── [id]/pdf/route.ts

components/  # Interface partagée et composants par fonctionnalité
lib/
├── api.ts, auth.ts, dataLoader.ts, espaces.ts
├── formats.ts, identifiants.ts, journal.ts
├── maFiche.ts, maFicheChauffeur.ts, theme.ts, useAction.ts
stores/      # État client, données métier et session
types/       # Types TypeScript métier
```

## Authentification et API

La session est gérée côté client avec Zustand et persistée dans `localStorage`. Le jeton d’accès est envoyé au backend dans l’en-tête `Authorization: Bearer`. L’authentification utilise les routes backend `/auth/login` et `/auth/moi`; les routes API Next.js protégées vérifient également le jeton auprès du backend.

## Installation

Créer un fichier `.env.local` à la racine et définir l’URL de l’API backend :

```env
NEXT_PUBLIC_API_URL=
```

Renseigner l’URL de l’API backend, avec son préfixe API si nécessaire. Aucun fichier `.env.example` n’est fourni dans le dépôt. Ne pas versionner de secrets.

Installer les dépendances et lancer le serveur de développement :

```bash
npm install
npm run dev
```

Par défaut, Next.js démarre sur [http://localhost:3000](http://localhost:3000). Le backend doit être accessible à l’URL configurée.

## Scripts

| Script | Commande | Rôle |
|---|---|---|
| `dev` | `next dev` | Serveur de développement |
| `build` | `next build` | Compilation de production |
| `start` | `next start` | Démarrage en production |
| `lint` | `eslint` | Vérification ESLint |
| `format` | `prettier --write app components lib stores types` | Formatage du code |

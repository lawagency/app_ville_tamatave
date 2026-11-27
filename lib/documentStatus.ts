export const JOURS_AVANT_EXPIRATION = 30;

export type StatutDocumentAffiche =
  | "en_attente"
  | "valide"
  | "bientot_expire"
  | "expire"
  | "remplace"
  | "archive"
  | "rejete";

type DocumentStatutSource = {
  statut: string;
  statut_effectif?: string;
  date_validite?: string | null;
};

const STATUTS_NON_CALCULES = new Set(["en_attente", "remplace", "archive", "rejete"]);

function dateLocaleIso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function statutDocumentAffiche(
  document: DocumentStatutSource,
  aujourdHui = new Date(),
): StatutDocumentAffiche {
  if (STATUTS_NON_CALCULES.has(document.statut)) {
    return document.statut as StatutDocumentAffiche;
  }
  if (
    document.statut_effectif === "valide" ||
    document.statut_effectif === "bientot_expire" ||
    document.statut_effectif === "expire"
  ) {
    return document.statut_effectif;
  }

  const dateValidite = document.date_validite?.slice(0, 10);
  if (!dateValidite) {
    return document.statut === "expire" ? "expire" : "valide";
  }

  const correspondance = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValidite);
  if (!correspondance) return document.statut === "expire" ? "expire" : "valide";
  const [, anneeTexte, moisTexte, jourTexte] = correspondance;
  const annee = Number(anneeTexte);
  const mois = Number(moisTexte);
  const jour = Number(jourTexte);
  const validationDate = new Date(Date.UTC(annee, mois - 1, jour));
  if (
    validationDate.getUTCFullYear() !== annee ||
    validationDate.getUTCMonth() !== mois - 1 ||
    validationDate.getUTCDate() !== jour
  ) {
    return document.statut === "expire" ? "expire" : "valide";
  }
  const dateExpiration = Date.UTC(annee, mois - 1, jour);
  const dateActuelle = dateLocaleIso(aujourdHui).split("-").map(Number);
  const dateDuJour = Date.UTC(dateActuelle[0], dateActuelle[1] - 1, dateActuelle[2]);
  const joursRestants = Math.floor((dateExpiration - dateDuJour) / 86_400_000);

  if (joursRestants < 0) return "expire";
  if (joursRestants <= JOURS_AVANT_EXPIRATION) return "bientot_expire";
  return "valide";
}

export function libelleStatutDocument(statut: StatutDocumentAffiche) {
  const libelles: Record<StatutDocumentAffiche, string> = {
    en_attente: "En attente de validation",
    valide: "Valide",
    bientot_expire: "Bientôt expiré",
    expire: "Expiré",
    remplace: "Remplacé",
    archive: "Archivé",
    rejete: "Rejeté",
  };
  return libelles[statut];
}

export function tonStatutDocument(statut: StatutDocumentAffiche) {
  const tons: Record<StatutDocumentAffiche, "success" | "warning" | "danger" | "muted"> = {
    en_attente: "warning",
    valide: "success",
    bientot_expire: "warning",
    expire: "danger",
    remplace: "warning",
    archive: "muted",
    rejete: "danger",
  };
  return tons[statut];
}

export function statutDocumentPourApi(statut: StatutDocumentAffiche) {
  return statut === "bientot_expire" ? "valide" : statut;
}

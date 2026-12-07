import { api } from "@/lib/api";
import { documentsRoutes } from "@/lib/apiRoutes";
import type { Alerte, Document } from "@/types";

function lienEntite(type: Alerte["cible_type"], id: number | null, role?: string | null) {
  if (!id) return null;
  if (role === "proprietaire") {
    if (type === "vehicule") return `/proprietaire/espace/vehicules/${id}`;
    if (type === "chauffeur") return `/proprietaire/espace/chauffeurs/${id}`;
    if (type === "proprietaire") return "/proprietaire/espace/profil";
    if (type === "controle") return "/proprietaire/espace";
  }
  if (type === "vehicule") return `/admin/vehicules/${id}`;
  if (type === "chauffeur") return `/admin/chauffeurs/${id}`;
  if (type === "proprietaire") return `/admin/proprietaires/${id}`;
  if (type === "controle") return "/admin/controles";
  return null;
}

export async function lienAlerte(
  alerte: Alerte,
  role?: string | null,
) {
  const estProprietaire = role === "proprietaire";
  if (alerte.type_alerte === "document_soumis") {
    return estProprietaire ? "/proprietaire/espace/documents" : "/admin/documents";
  }

  if (alerte.type_alerte.startsWith("document_") && (alerte.document_id ?? alerte.cible_id)) {
    const documentId = alerte.document_id ?? alerte.cible_id;
    if (!documentId) return "/admin/documents";
    const document = await api<Document>(documentsRoutes.detail(documentId));
    return (
      (estProprietaire ? "/proprietaire/espace/documents" : null) ??
      lienEntite(
        document.vehicule_id
          ? "vehicule"
          : document.chauffeur_id
            ? "chauffeur"
            : document.proprietaire_id
              ? "proprietaire"
              : null,
        document.vehicule_id ?? document.chauffeur_id ?? document.proprietaire_id ?? null,
        role,
      ) ?? "/admin/documents"
    );
  }

  if (estProprietaire && (
    alerte.type_alerte === "vente_en_attente" ||
    alerte.type_alerte === "vehicule_en_vente"
  )) return "/proprietaire/espace/ventes";
  if (
    alerte.type_alerte === "vente_en_attente" ||
    alerte.type_alerte === "vehicule_en_vente"
  ) return "/admin/vehicules";
  if (alerte.type_alerte === "paiement_impaye") return "/admin/controles";
  return (
    lienEntite(alerte.cible_type, alerte.cible_id, role) ??
    (alerte.type_alerte === "controle_a_suivre" && alerte.controle_id
      ? "/admin/controles"
      : "/admin/dashboard")
  );
}

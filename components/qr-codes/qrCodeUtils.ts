import { fichierUrl } from "@/lib/api";
import { qrCodesRoutes } from "@/lib/apiRoutes";
import { useAuthStore } from "@/stores";
import {
  CIBLES_QR_CODE,
  marqueModele,
  type Chauffeur,
  type Proprietaire,
  type QrCode,
  type Vehicule,
} from "@/types";

export function imageUrlDuQrCode(
  qr: Pick<
    QrCode,
    "id" | "chemin_image" | "image_chemin" | "qr_image_chemin" | "fichier_chemin" | "image_url"
  >,
) {
  if (qr.image_url) {
    if (/^(https?:|data:|blob:)/.test(qr.image_url)) return qr.image_url;
    return fichierUrl(qr.image_url);
  }
  const chemin = qr.chemin_image ?? qr.image_chemin ?? qr.qr_image_chemin ?? qr.fichier_chemin;
  if (chemin) return fichierUrl(chemin);
  if (qr.id) return `${process.env.NEXT_PUBLIC_API_URL}${qrCodesRoutes.image(qr.id)}`;
  return null;
}

type Lookups = {
  vehicules: Vehicule[];
  chauffeurs: Chauffeur[];
  proprietaires: Proprietaire[];
};

export function libelleCibleQrCode(qr: QrCode, lookups: Lookups): { titre: string; sousTitre?: string } {
  if (qr.cible_label || qr.cible_nom) {
    return {
      titre: qr.cible_label ?? qr.cible_nom ?? "",
      sousTitre: qr.cible_identifiant ?? undefined,
    };
  }

  if (qr.cible_type === "vehicule") {
    if (qr.vehicule_immatriculation) {
      const mm = [qr.vehicule_marque, qr.vehicule_modele].filter(Boolean).join(" ");
      return { titre: qr.vehicule_immatriculation, sousTitre: mm || undefined };
    }
    const v = lookups.vehicules.find((item) => Number(item.id) === Number(qr.cible_id));
    if (v) {
      return { titre: v.immatriculation, sousTitre: marqueModele(v) ?? v.identifiant };
    }
  }

  if (qr.cible_type === "chauffeur") {
    if (qr.chauffeur_nom || qr.chauffeur_prenom) {
      return {
        titre: `${qr.chauffeur_prenom ?? ""} ${(qr.chauffeur_nom ?? "").toUpperCase()}`.trim(),
        sousTitre: qr.cible_identifiant ?? undefined,
      };
    }
    const c = lookups.chauffeurs.find((item) => Number(item.id) === Number(qr.cible_id));
    if (c) {
      return { titre: `${c.prenom} ${c.nom.toUpperCase()}`, sousTitre: c.identifiant };
    }
  }

  if (qr.cible_type === "proprietaire") {
    if (qr.proprietaire_nom || qr.proprietaire_prenom) {
      return {
        titre: `${qr.proprietaire_prenom ?? ""} ${(qr.proprietaire_nom ?? "").toUpperCase()}`.trim(),
        sousTitre: qr.cible_identifiant ?? undefined,
      };
    }
    const p = lookups.proprietaires.find((item) => Number(item.id) === Number(qr.cible_id));
    if (p) {
      return { titre: `${p.prenom} ${p.nom.toUpperCase()}`, sousTitre: p.identifiant };
    }
  }

  return { titre: `${CIBLES_QR_CODE[qr.cible_type]} #${qr.cible_id}` };
}

export async function telechargerImageQrCode(qr: QrCode) {
  const url = qr.id
    ? `${process.env.NEXT_PUBLIC_API_URL}${qrCodesRoutes.image(qr.id)}`
    : imageUrlDuQrCode(qr);
  if (!url) throw new Error("Image du QR code indisponible.");

  const nomFichier = `qr-${qr.cible_type}-${qr.code}.png`;
  const token = useAuthStore.getState().token;

  try {
    const res = await fetch(url, {
      headers: token && !url.startsWith("data:") ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) throw new Error(`Erreur ${res.status}`);
    const blob = await res.blob();
    const bytes = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
    const signaturePng = [137, 80, 78, 71, 13, 10, 26, 10];
    if (!signaturePng.every((byte, index) => bytes[index] === byte)) {
      throw new Error("Le serveur n'a pas renvoyé une image PNG valide.");
    }
    const objectUrl = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = objectUrl;
    lien.download = nomFichier;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    URL.revokeObjectURL(objectUrl);
  } catch (error) {
    throw error instanceof Error ? error : new Error("Échec du téléchargement du QR code.");
  }
}

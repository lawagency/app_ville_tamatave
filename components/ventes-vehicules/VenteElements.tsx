"use client";

import { useState } from "react";
import { Car } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { fichierUrl } from "@/lib/api";
import { photoVehiculeVente, statutVente } from "@/lib/ventesVehicules";
import { STATUTS_VENTE_VEHICULE, type StatutVenteVehicule, type VenteVehicule } from "@/types";

/** Statut d'une vente, avec repli si l'API n'en renvoie pas. */
export function statutDeVente(
  vente: VenteVehicule,
  statutParDefaut?: StatutVenteVehicule,
): StatutVenteVehicule | undefined {
  return statutVente(vente, statutParDefaut);
}

/** Badge du statut de vente : libellé et ton viennent de `STATUTS_VENTE_VEHICULE`. */
export function BadgeStatutVente({
  statut,
  statutParDefaut,
}: {
  statut?: StatutVenteVehicule | null;
  statutParDefaut?: StatutVenteVehicule;
}) {
  const code = statut && statut in STATUTS_VENTE_VEHICULE ? statut : statutParDefaut;
  const valeur = (code && STATUTS_VENTE_VEHICULE[code]) ?? {
    label: "Statut indisponible",
    tone: "muted" as const,
  };
  return <StatusBadge tone={valeur.tone} label={valeur.label} />;
}

/**
 * Photo d'un véhicule en vente : image recadrée, sinon icône voiture et
 * « Pas de photo ». Même logique d'URL que Mes véhicules (`fichierUrl`).
 */
export function PhotoVente({
  vente,
  ratio = "aspect-[16/10]",
  iconClassName = "size-8",
  bandeSansPhoto = false,
}: {
  vente: VenteVehicule;
  ratio?: string;
  iconClassName?: string;
  /** Sans photo : bandeau compact (icône + texte sur une ligne) au lieu du format. */
  bandeSansPhoto?: boolean;
}) {
  const [cassee, setCassee] = useState(false);
  const src = fichierUrl(photoVehiculeVente(vente));
  const avecPhoto = !!src && !cassee;

  return (
    <span
      className={`flex w-full shrink-0 items-center justify-center overflow-hidden bg-primary/5 ${
        avecPhoto || !bandeSansPhoto ? ratio : "py-4"
      }`}
    >
      {avecPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- image servie par l'API
        <img
          src={src}
          alt=""
          onError={() => setCassee(true)}
          className="size-full object-cover"
        />
      ) : (
        <span
          className={`flex items-center justify-center gap-2 text-text-muted ${
            bandeSansPhoto ? "" : "flex-col gap-1"
          }`}
        >
          <Car className={`shrink-0 ${iconClassName}`} aria-hidden="true" />
          <span className="text-xs">Pas de photo</span>
        </span>
      )}
    </span>
  );
}

/** Vignette d'une carte de suivi : largeur fixe, hauteur de la carte, photo recadrée. */
export function VignetteSuivi({ vente }: { vente: VenteVehicule }) {
  const [cassee, setCassee] = useState(false);
  const src = fichierUrl(photoVehiculeVente(vente));
  const avecPhoto = !!src && !cassee;

  return (
    <span className="relative flex w-20 shrink-0 items-center justify-center self-stretch overflow-hidden bg-primary/5 sm:w-28">
      {avecPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- image servie par l'API
        <img
          src={src}
          alt=""
          onError={() => setCassee(true)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <Car className="size-6 shrink-0 text-text-muted" aria-hidden="true" />
      )}
    </span>
  );
}

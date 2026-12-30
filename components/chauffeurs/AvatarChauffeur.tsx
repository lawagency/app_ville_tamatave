"use client";

import { useState } from "react";

function initiales(texte: string) {
  return texte
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot[0]?.toUpperCase() ?? "")
    .join("");
}

/** Avatar rond d'un chauffeur : photo si elle se charge, sinon initiales sur fond accent doux. */
export default function AvatarChauffeur({
  nom,
  photo,
  className = "size-11",
  onErreur,
}: {
  nom: string;
  photo?: string | null;
  className?: string;
  /** Appelé quand la photo ne se charge pas, pour adapter l'affichage autour. */
  onErreur?: () => void;
}) {
  // URL qui a échoué : une nouvelle photo redonne sa chance à l'image
  const [urlEnErreur, setUrlEnErreur] = useState<string | null>(null);

  const afficherPhoto = !!photo && urlEnErreur !== photo;

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-accent/20 text-sm font-bold text-text-main ${className}`}
    >
      {afficherPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- image servie par l'API
        <img
          src={photo}
          alt=""
          aria-hidden="true"
          onError={() => {
            setUrlEnErreur(photo ?? null);
            onErreur?.();
          }}
          className="size-full object-cover object-center"
        />
      ) : (
        <span aria-hidden="true">{initiales(nom)}</span>
      )}
    </span>
  );
}

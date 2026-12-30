"use client";

import { useState } from "react";
import { Car } from "lucide-react";

/** Vignette rectangulaire d'un véhicule : photo recadrée, sinon icône voiture sur fond doux. */
export default function VignetteVehicule({
  photo,
  className = "w-16 sm:w-20",
  iconClassName = "size-5",
  onErreur,
}: {
  photo?: string | null;
  className?: string;
  iconClassName?: string;
  onErreur?: () => void;
}) {
  const [cassee, setCassee] = useState(false);
  const src = photo && !cassee ? photo : null;

  return (
    <span
      className={`flex aspect-[4/3] shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-border bg-primary/5 ${className}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- image servie par l'API
        <img
          src={src}
          alt=""
          onError={() => {
            setCassee(true);
            onErreur?.();
          }}
          className="size-full object-cover"
        />
      ) : (
        <Car className={`shrink-0 text-text-muted ${iconClassName}`} aria-hidden="true" />
      )}
    </span>
  );
}

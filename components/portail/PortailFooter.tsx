import Link from "next/link";
import { MapPin, Phone } from "lucide-react";

const liens = [
  { href: "/", label: "Accueil" },
  { href: "/recherche", label: "Recherche" },
];

export default function PortailFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-md bg-primary font-extrabold text-accent">
                VT
              </span>
              <span className="leading-tight">
                <span className="block font-bold text-primary">Ville de Toamasina</span>
                <span className="block text-xs text-text-muted">
                  Portail des Transports Urbains
                </span>
              </span>
            </Link>
            <p className="max-w-xs text-sm text-text-muted">
              Vérifiez les véhicules, les chauffeurs et les autorisations de circulation à
              Toamasina.
            </p>
          </div>

          <div>
            <h2 className="font-semibold text-text-main">Liens utiles</h2>
            <ul className="mt-4 space-y-3 text-sm text-text-muted">
              {liens.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="transition-colors hover:text-primary">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-semibold text-text-main">Informations</h2>
            <div className="mt-4 space-y-3 text-sm text-text-muted">
              <p>Direction des Transports Urbains</p>
              <p>Hôtel de Ville, Toamasina 501</p>
            </div>
          </div>

          <div>
            <h2 className="font-semibold text-text-main">Contact</h2>
            <p className="mt-4 text-sm text-text-muted">
              Pour toute information concernant le portail, contactez la mairie.
            </p>
            <a
              href="tel:+261205332100"
              className="mt-3 inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-primary"
            >
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              +261 20 53 321 00
            </a>
            <p className="mt-2 inline-flex items-center gap-2 text-sm text-text-muted">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              Toamasina, Madagascar
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-5 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Ville de Toamasina</p>
          <p>Portail de vérification des transports urbains</p>
        </div>
      </div>
    </footer>
  );
}

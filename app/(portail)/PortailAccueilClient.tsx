"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, QrCode, Search, ShieldCheck, Smartphone } from "lucide-react";
import TrafficIllustration from "@/components/login/TrafficIllustration";
import QrScannerModal from "@/components/portail/QrScannerModal";

const ETAPES = [
  {
    icon: QrCode,
    titre: "1. Scanner ou rechercher",
    texte: "Scannez le QR code du véhicule ou saisissez son numéro d'immatriculation / matricule.",
  },
  {
    icon: CheckCircle2,
    titre: "2. Vérifier la conformité",
    texte: "Consultez immédiatement le statut de circulation et les éventuelles pièces expirées.",
  },
  {
    icon: ShieldCheck,
    titre: "3. Contrôle sur le terrain",
    texte: "Les agents de contrôle peuvent enregistrer leurs vérifications même hors-ligne.",
  },
];

export default function PortailAccueilClient() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [scannerOuvert, setScannerOuvert] = useState(false);

  function rechercher(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/recherche?q=${encodeURIComponent(q)}` : "/recherche");
  }

  return (
    <>
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-14">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-secondary">
            Commune Urbaine de Toamasina
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-tight text-primary sm:text-4xl">
            Portail des Transports Urbains
          </h1>
          <div className="mt-4 h-1 w-12 rounded-sm bg-accent" />
          <p className="mt-5 text-text-muted">
            Vérifiez en quelques secondes la régularité d'un véhicule de transport, de son
            chauffeur et de son autorisation de circulation sur la commune de Toamasina.
          </p>

          <form onSubmit={rechercher} className="mt-7 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Immatriculation ou Matricule (ex. 1234 TBA)"
                className="input-field bg-surface pl-9"
              />
            </div>
            <button type="submit" className="btn-primary shrink-0">
              Rechercher
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setScannerOuvert(true)}
              className="btn-secondary inline-flex items-center gap-2 px-5 py-3"
            >
              <QrCode className="size-5" />
              Scanner un QR Code
            </button>
            <Link href="/login" className="btn-ghost inline-flex items-center gap-2">
              <Smartphone className="size-4" />
              Espace connexion
            </Link>
          </div>
        </div>

        <div className="hidden lg:block">
          <TrafficIllustration />
        </div>
      </section>

      <section className="border-t border-border bg-surface py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-xl font-bold text-primary">Vérifier la légalité d'un véhicule</h2>
          <p className="mt-1 text-sm text-text-muted">
            Un outil public et transparent pour les usagers, propriétaires, chauffeurs et unités de
            contrôle.
          </p>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {ETAPES.map(({ icon: Icon, titre, texte }) => (
              <div key={titre} className="card">
                <span className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 font-bold text-text-main">{titre}</h3>
                <p className="mt-1.5 text-sm text-text-muted">{texte}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <QrScannerModal open={scannerOuvert} onClose={() => setScannerOuvert(false)} />
    </>
  );
}
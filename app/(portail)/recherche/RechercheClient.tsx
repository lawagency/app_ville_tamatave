"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Car, Contact, Search, UserRound, Shield } from "lucide-react";
import ControleModal from "@/components/portail/ControleModal";
import VerificationResultat from "@/components/portail/VerificationResultat";
import Skeleton from "@/components/Skeleton";
import { StatusBadge } from "@/components/ui";
import { peutFaire } from "@/lib/espaces";
import { useAuthStore } from "@/stores";
import {
  AUTORISATIONS_CIRCULATION,
  STATUTS_CHAUFFEUR,
  STATUTS_FICHE,
  STATUTS_VEHICULE,
  type AutorisationCirculation,
  type QrCodeScanResult,
  type StatutChauffeur,
  type StatutFiche,
  type StatutVehicule,
} from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
import { portailRoutes, qrCodesRoutes } from "@/lib/apiRoutes";

type ResultatRecherche = {
  type: "vehicule" | "chauffeur" | "proprietaire";
  id: number;
  libelle: string;
  statut: string;
  details?: Record<string, unknown>;
};

const TYPE_META = {
  vehicule: { label: "Véhicule", icon: Car },
  chauffeur: { label: "Chauffeur", icon: Contact },
  proprietaire: { label: "Propriétaire", icon: UserRound },
} as const;

function badgeStatut(item: ResultatRecherche) {
  if (item.type === "vehicule" && item.statut in STATUTS_VEHICULE) {
    return STATUTS_VEHICULE[item.statut as StatutVehicule];
  }
  if (item.type === "chauffeur" && item.statut in STATUTS_CHAUFFEUR) {
    return STATUTS_CHAUFFEUR[item.statut as StatutChauffeur];
  }
  if (item.type === "proprietaire" && item.statut in STATUTS_FICHE) {
    return STATUTS_FICHE[item.statut as StatutFiche];
  }
  return { label: item.statut, tone: "muted" as const };
}

function RechercheContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q") ?? "";

  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const demandeControle = searchParams.get("controle") === "1";
  const typeCibleRetour = searchParams.get("type");
  const idCibleRetour = Number(searchParams.get("cible_id"));

  const [saisieEtat, setSaisieEtat] = useState({ recherche: qParam, valeur: qParam });
  const saisie = saisieEtat.recherche === qParam ? saisieEtat.valeur : qParam;
  const [results, setResults] = useState<ResultatRecherche[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [controleModal, setControleModal] = useState<{
    item: ResultatRecherche | null;
    open: boolean;
  }>({ item: null, open: false });
  const [detailData, setDetailData] = useState<QrCodeScanResult | null>(null);
  const [detailCode, setDetailCode] = useState("");
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(typeof window !== "undefined" && window.innerWidth < 768);
  }, []);

  useEffect(() => {
    const q = qParam.trim();
    if (!q) {
      return;
    }

    let annule = false;
    async function charger() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `${API_URL}${portailRoutes.recherche}?q=${encodeURIComponent(q)}`,
        );
        const data = await res.json().catch(() => null);
        if (annule) return;
        if (!res.ok) {
          throw new Error(data?.message ?? `Erreur ${res.status}`);
        }
        setResults(Array.isArray(data) ? data : (data?.data ?? []));
      } catch (e) {
        if (!annule) {
          setError((e as Error).message || "Impossible d'effectuer la recherche.");
          setResults([]);
        }
      } finally {
        if (!annule) setLoading(false);
      }
    }

    void charger();
    return () => {
      annule = true;
    };
  }, [qParam]);

  async function fetchDetail(type: string, id: number) {
    try {
      const res = await fetch(`${API_URL}${qrCodesRoutes.cible(type, id)}`);
      const data = await res.json();
      setDetailData(data as QrCodeScanResult);
      setDetailCode(`${type}-${id}`);
    } catch {
      setDetailData(null);
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = saisie.trim();
    setControleModal({ item: null, open: false });
    setDetailData(null);
    router.push(q ? `/recherche?q=${encodeURIComponent(q)}` : "/recherche");
  }

  function ouvrirControle(item: ResultatRecherche) {
    setControleModal({ item, open: true });
  }

  function fermerControle() {
    setControleModal({ item: null, open: false });
    if (demandeControle) {
      router.replace(`/recherche?q=${encodeURIComponent(qParam)}`, { scroll: false });
    }
  }

  const estAgent = Boolean(
    hydrated &&
      token &&
      user &&
      (peutFaire(user, "controles", "creer") || user.role === "agent_police"),
  );

  const retourControle =
    demandeControle &&
    estAgent &&
    !loading &&
    !error &&
    Number.isInteger(idCibleRetour) &&
    idCibleRetour > 0
      ? results.find(
          (resultat) =>
            resultat.type === typeCibleRetour && Number(resultat.id) === idCibleRetour,
        ) ?? null
      : null;
  const itemControle = controleModal.item ?? retourControle;
  const controleOuvert = controleModal.open || retourControle !== null;
  const rawTypeVehiculeId =
    itemControle?.type === "vehicule"
      ? (itemControle.details?.type_vehicule_id ?? itemControle.details?.type_id)
      : undefined;
  const typeVehiculeControle =
    typeof rawTypeVehiculeId === "number"
      ? rawTypeVehiculeId
      : typeof rawTypeVehiculeId === "string" && /^\d+$/.test(rawTypeVehiculeId)
        ? Number(rawTypeVehiculeId)
        : undefined;

  return (
    <>
      <div className="mx-auto w-full max-w-4xl px-6 py-0 sm:py-8">
        <div className="card mobile-flat">
          <h1 className="page-title">Recherche manuelle</h1>
          <p className="mt-1 text-sm text-text-muted">
            Recherchez un véhicule, un chauffeur ou un propriétaire par immatriculation, nom ou
            matricule.
          </p>

          <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={saisie}
                onChange={(e) => setSaisieEtat({ recherche: qParam, valeur: e.target.value })}
                placeholder="Immatriculation, matricule (VEH-0005), nom…"
                className="input-field pl-9"
              />
            </div>
            <button type="submit" className="btn-primary shrink-0">
              Rechercher
            </button>
          </form>
        </div>

        {error && <p className="alert-error mt-6">{error}</p>}

        {loading && (
          <div className="mt-6 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card mobile-flat">
                <Skeleton className="h-5 w-64" />
                <Skeleton className="mt-2 h-4 w-40" />
              </div>
            ))}
          </div>
        )}

        {!loading && !error && qParam.trim() && results.length === 0 && (
          <div className="card mobile-flat mt-6 text-center text-sm text-text-muted">
            Aucun résultat pour « {qParam} ».
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="mt-6 space-y-3">
            {results.map((item) => {
              const meta = TYPE_META[item.type] ?? TYPE_META.vehicule;
              const Icon = meta.icon;
              const statut = badgeStatut(item);
              const details = item.details ?? {};
              const typeVehiculeNom =
                typeof details.type_vehicule_nom === "string" && details.type_vehicule_nom
                  ? details.type_vehicule_nom
                  : undefined;
              const autorisationKey = details.autorisation_circulation as
                | AutorisationCirculation
                | undefined;
              const autorisation = autorisationKey
                ? AUTORISATIONS_CIRCULATION[autorisationKey]
                : undefined;

              return (
                <article key={`${item.type}-${item.id}`} className="card mobile-flat space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    {isMobile ? (
                      <div
                        onClick={() => fetchDetail(item.type, item.id)}
                        className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3 rounded-sm border border-border cursor-pointer hover:bg-background transition-colors"
                        aria-label={`Afficher les détails : ${item.libelle}`}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && fetchDetail(item.type, item.id)}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <Icon className="size-5" />
                          </span>
                          <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                              {meta.label}
                            </span>
                            <h2 className="font-bold text-text-main">{item.libelle}</h2>
                            <div className="mt-1 flex flex-wrap gap-2 text-xs text-text-muted">
                              {typeof details.couleur === "string" && details.couleur && (
                                <span>Couleur : {details.couleur}</span>
                              )}
                              {typeof details.statut_professionnel === "string" &&
                                details.statut_professionnel && (
                                  <span>Situation : {details.statut_professionnel}</span>
                                )}
                              {typeVehiculeNom && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                                  {typeVehiculeNom}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge tone={statut.tone} label={statut.label} />
                          {autorisation && (
                            <StatusBadge tone={autorisation.tone} label={autorisation.label} />
                          )}
                        </div>
                      </div>
                    ) : (
                      <Link
                        href={`/recherche/${item.type}/${item.id}?q=${encodeURIComponent(qParam)}`}
                        className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        aria-label={`Afficher les détails : ${item.libelle}`}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <Icon className="size-5" />
                          </span>
                          <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                              {meta.label}
                            </span>
                            <h2 className="font-bold text-text-main">{item.libelle}</h2>
                            <div className="mt-1 flex flex-wrap gap-2 text-xs text-text-muted">
                              {typeof details.couleur === "string" && details.couleur && (
                                <span>Couleur : {details.couleur}</span>
                              )}
                              {typeof details.statut_professionnel === "string" &&
                                details.statut_professionnel && (
                                  <span>Situation : {details.statut_professionnel}</span>
                                )}
                              {typeVehiculeNom && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                                  {typeVehiculeNom}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge tone={statut.tone} label={statut.label} />
                          {autorisation && (
                            <StatusBadge tone={autorisation.tone} label={autorisation.label} />
                          )}
                        </div>
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => ouvrirControle(item)}
                      className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                      aria-label="Contrôler"
                    >
                      <Shield className="size-3.5" />
                      Contrôler
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {detailData && isMobile && (
          <div className="mt-6">
            <VerificationResultat data={detailData} code={detailCode} />
          </div>
        )}
      </div>

      <ControleModal
        open={controleOuvert}
        onClose={fermerControle}
        typeControle="recherche_manuelle"
        vehiculeId={itemControle?.type === "vehicule" ? itemControle.id : undefined}
        typeVehiculeId={typeVehiculeControle}
        chauffeurId={itemControle?.type === "chauffeur" ? itemControle.id : undefined}
        proprietaireId={itemControle?.type === "proprietaire" ? itemControle.id : undefined}
        referenceCode={qParam.trim() || undefined}
      />
    </>
  );
}

export default function RechercheClient() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-4xl px-6 py-0 sm:py-8">
          <div className="card mobile-flat space-y-4">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      }
    >
      <RechercheContent />
    </Suspense>
  );
}

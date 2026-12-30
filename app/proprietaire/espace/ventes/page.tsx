"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, FileText, Info, RotateCcw, Search, Tag, X, type LucideIcon } from "lucide-react";
import { ConfirmDialog } from "@/components/Modal";
import SelectSearchable from "@/components/SelectSearchable";
import Skeleton from "@/components/Skeleton";
import AnnonceVente from "@/components/ventes-vehicules/AnnonceVente";
import DetailVente from "@/components/ventes-vehicules/DetailVente";
import LigneVente from "@/components/ventes-vehicules/LigneVente";
import PaginationVentes from "@/components/ventes-vehicules/PaginationVentes";
import { api } from "@/lib/api";
import { peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import {
  chargerVentes,
  codeVehiculeVente,
  estVendeurConnecte,
  immatriculationVente,
  marqueVehiculeVente,
  modeleVehiculeVente,
  nomVehiculeVente,
  statutVente,
  typeVehiculeVente,
  vendeurAffiche,
  categorieVehiculeVente,
  type ProprietaireConnecte,
} from "@/lib/ventesVehicules";
import { ventesVehiculesRoutes } from "@/lib/apiRoutes";
import { useAuthStore, useMaFicheStore } from "@/stores";
import type { VenteVehicule } from "@/types";

type Onglet = "marche" | "ventes" | "achats";
type Tri = "recent" | "prix_asc" | "prix_desc";

const ONGLETS: { key: Onglet; label: string; court: string; icon: LucideIcon }[] = [
  { key: "marche", label: "En vente", court: "En vente", icon: Tag },
  { key: "ventes", label: "Mes ventes", court: "Mes ventes", icon: FileText },
  { key: "achats", label: "Mes demandes", court: "Demandes", icon: FileText },
];

const TRIS = [
  { value: "recent", label: "Plus récent" },
  { value: "prix_asc", label: "Prix croissant" },
  { value: "prix_desc", label: "Prix décroissant" },
];

const TAILLE_CATALOGUE = 12;
const TAILLE_SUIVI = 10;

type Liste = { rows: VenteVehicule[]; loading: boolean; error?: string };

const LISTE_VIDE: Liste = { rows: [], loading: true };

function normaliser(texte: string) {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function compteStatut(rows: VenteVehicule[], statut: string) {
  return rows.filter((vente) => statutVente(vente) === statut).length;
}

function EtatVide({
  icon: Icon,
  phrase,
  action,
}: {
  icon: LucideIcon;
  phrase: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-surface px-4 py-12 text-center">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
        <Icon className="size-6" />
      </span>
      <p className="max-w-md text-sm text-text-muted">{phrase}</p>
      {action}
    </div>
  );
}

function ChipKpi({ label, valeur }: { label?: string; valeur: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center gap-1 rounded-[var(--radius-md)] border border-border bg-surface px-2 py-1 sm:flex-none">
      {label && <span className="truncate text-[11px] text-text-muted sm:text-xs">{label}</span>}
      <span className="shrink-0 text-xs font-bold text-text-main">{valeur}</span>
    </div>
  );
}

function SqueletteCatalogue() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-64 rounded-[var(--radius-lg)]" />
      ))}
    </div>
  );
}

function SqueletteSuivi() {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {[0, 1].map((i) => (
        <Skeleton key={i} className="h-40 rounded-[var(--radius-lg)]" />
      ))}
    </div>
  );
}

export default function VentesProprietairePage() {
  const user = useAuthStore((s) => s.user);
  const fiche = useMaFicheStore((s) => s.fiche);
  const voit = peutVoir(user, "mes_ventes");
  // Même logique de permission que l'action actuelle de la page
  const peutAccepter =
    user?.role === "super_admin" || user?.permissions?.mes_ventes?.modifier === true;
  const peutAnnuler = peutAccepter;

  const [onglet, setOnglet] = useState<Onglet>("marche");
  const [marche, setMarche] = useState<Liste>(LISTE_VIDE);
  const [ventes, setVentes] = useState<Liste>(LISTE_VIDE);
  const [achats, setAchats] = useState<Liste>(LISTE_VIDE);
  const [recherche, setRecherche] = useState("");
  const [filtreMarque, setFiltreMarque] = useState("");
  const [filtreType, setFiltreType] = useState("");
  const [prixMax, setPrixMax] = useState("");
  const [tri, setTri] = useState<Tri>("recent");
  const [resetKey, setResetKey] = useState(0);
  const [page, setPage] = useState(1);
  const [selection, setSelection] = useState<{ onglet: Onglet; vente: VenteVehicule } | null>(
    null,
  );
  const [detail, setDetail] = useState<{ id: number; vente: VenteVehicule } | null>(null);
  const [venteAAnnuler, setVenteAAnnuler] = useState<VenteVehicule | null>(null);
  const demande = useRef(0);
  const action = useAction();
  const annulation = useAction();

  const moi = useMemo<ProprietaireConnecte>(
    () => ({
      id: fiche?.id ?? null,
      nom: fiche
        ? `${fiche.prenom} ${fiche.nom}`
        : user
          ? `${user.prenom} ${user.nom}`
          : null,
    }),
    [fiche, user],
  );

  const charger = useCallback(async () => {
    const courant = ++demande.current;
    const chargers: (() => Promise<void>)[] = [
      () =>
        chargerVentes(`${ventesVehiculesRoutes.list}?statut=en_vente`)
          .then((rows) => {
            if (courant === demande.current) setMarche({ rows, loading: false });
          })
          .catch((e: Error) => {
            if (courant === demande.current)
              setMarche({ rows: [], loading: false, error: e.message });
          }),
      () =>
        chargerVentes(ventesVehiculesRoutes.mesVentes)
          .then((rows) => {
            if (courant === demande.current) setVentes({ rows, loading: false });
          })
          .catch((e: Error) => {
            if (courant === demande.current)
              setVentes({ rows: [], loading: false, error: e.message });
          }),
      () =>
        chargerVentes(ventesVehiculesRoutes.mesAchats)
          .then((rows) => {
            if (courant === demande.current) setAchats({ rows, loading: false });
          })
          .catch((e: Error) => {
            if (courant === demande.current)
              setAchats({ rows: [], loading: false, error: e.message });
          }),
    ];
    setMarche((l) => ({ ...l, loading: true, error: undefined }));
    setVentes((l) => ({ ...l, loading: true, error: undefined }));
    setAchats((l) => ({ ...l, loading: true, error: undefined }));
    await Promise.all(chargers.map((c) => c()));
  }, []);

  useEffect(() => {
    if (voit) void Promise.resolve().then(charger);
  }, [voit, charger]);

  // Détail : endpoint propriétaire pour ses ventes et ses demandes ; sinon données de la liste
  useEffect(() => {
    if (!selection || selection.onglet === "marche") return;
    let actif = true;
    api<VenteVehicule>(ventesVehiculesRoutes.mesVentesDetail(selection.vente.id))
      .then((v) => {
        if (actif) setDetail({ id: selection.vente.id, vente: v });
      })
      .catch(() => {
        // On garde les données déjà présentes dans la liste
      });
    return () => {
      actif = false;
    };
  }, [selection]);

  const idsMesVentes = useMemo(() => new Set(ventes.rows.map((v) => v.id)), [ventes.rows]);

  // Annonces des autres propriétaires : on retire les véhicules du propriétaire connecté
  const annoncesBase = useMemo(
    () =>
      marche.rows.filter(
        (vente) =>
          !estVendeurConnecte(vente, moi) &&
          !idsMesVentes.has(vente.id) &&
          (!statutVente(vente) || statutVente(vente) === "en_vente"),
      ),
    [marche.rows, moi, idsMesVentes],
  );

  const optionsMarques = useMemo(() => {
    const valeurs = new Set<string>();
    annoncesBase.forEach((vente) => {
      const marque = marqueVehiculeVente(vente);
      if (marque) valeurs.add(marque);
    });
    return [...valeurs]
      .sort((a, b) => a.localeCompare(b, "fr"))
      .map((valeur) => ({ value: valeur, label: valeur }));
  }, [annoncesBase]);

  const optionsTypes = useMemo(() => {
    const valeurs = new Set<string>();
    annoncesBase.forEach((vente) => {
      const type = typeVehiculeVente(vente);
      if (type) valeurs.add(type);
    });
    return [...valeurs]
      .sort((a, b) => a.localeCompare(b, "fr"))
      .map((valeur) => ({ value: valeur, label: valeur }));
  }, [annoncesBase]);

  const filtresActifs =
    recherche.trim() !== "" || filtreMarque !== "" || filtreType !== "" || prixMax.trim() !== "";

  const annonces = useMemo(() => {
    const q = normaliser(recherche);
    const max = prixMax.trim() === "" ? null : Number(prixMax);
    const filtrees = annoncesBase.filter((vente) => {
      if (filtreMarque && marqueVehiculeVente(vente) !== filtreMarque) return false;
      if (filtreType && typeVehiculeVente(vente) !== filtreType) return false;
      if (max !== null && Number.isFinite(max)) {
        const prix = Number(vente.prix);
        if (!Number.isFinite(prix) || prix > max) return false;
      }
      if (!q) return true;
      const texte = [
        immatriculationVente(vente),
        codeVehiculeVente(vente),
        marqueVehiculeVente(vente),
        modeleVehiculeVente(vente),
        typeVehiculeVente(vente),
        categorieVehiculeVente(vente),
        vendeurAffiche(vente, moi),
        vente.notes,
      ]
        .filter(Boolean)
        .join(" ");
      return normaliser(texte).includes(q);
    });

    const valeurPrix = (vente: VenteVehicule) => {
      const n = Number(vente.prix);
      return Number.isFinite(n) ? n : 0;
    };
    return [...filtrees].sort((a, b) => {
      if (tri === "prix_asc") return valeurPrix(a) - valeurPrix(b);
      if (tri === "prix_desc") return valeurPrix(b) - valeurPrix(a);
      const da = a.date_mise_en_vente ?? "";
      const db = b.date_mise_en_vente ?? "";
      return db.localeCompare(da) || Number(b.id) - Number(a.id);
    });
  }, [annoncesBase, recherche, filtreMarque, filtreType, prixMax, tri, moi]);

  const compteDe = (key: Onglet): number | undefined => {
    if (key === "marche")
      return marche.loading || marche.error ? undefined : annoncesBase.length;
    if (key === "ventes") return ventes.loading || ventes.error ? undefined : ventes.rows.length;
    return achats.loading || achats.error ? undefined : achats.rows.length;
  };

  const kpiVentes = useMemo(() => {
    if (ventes.loading || ventes.error) return [];
    return [
      { label: "En vente", valeur: compteStatut(ventes.rows, "en_vente") },
      { label: "Attente", valeur: compteStatut(ventes.rows, "en_attente") },
      { label: "Validées", valeur: compteStatut(ventes.rows, "validee") },
    ].filter((item) => item.valeur > 0);
  }, [ventes]);

  const kpiDemandes = useMemo(() => {
    if (achats.loading || achats.error) return [];
    return [
      { label: "En attente", valeur: compteStatut(achats.rows, "en_attente") },
      { label: "Validées", valeur: compteStatut(achats.rows, "validee") },
      { label: "Rejetées", valeur: compteStatut(achats.rows, "rejetee") },
    ].filter((item) => item.valeur > 0);
  }, [achats]);

  const venteActive = (vente: VenteVehicule) =>
    ["en_vente", "en_attente"].includes(statutVente(vente) ?? "");

  // Pagination côté frontend : catalogue 12 par page, suivi 10 par page
  const lignesActives =
    onglet === "marche" ? annonces : onglet === "ventes" ? ventes.rows : achats.rows;
  const taillePage = onglet === "marche" ? TAILLE_CATALOGUE : TAILLE_SUIVI;
  const pageCount = Math.max(1, Math.ceil(lignesActives.length / taillePage));
  const pageCourante = Math.min(page, pageCount);
  const lignesPage = lignesActives.slice(
    (pageCourante - 1) * taillePage,
    pageCourante * taillePage,
  );

  function changerOnglet(key: Onglet) {
    setOnglet(key);
    setPage(1);
  }

  function reinitialiserFiltres() {
    setRecherche("");
    setFiltreMarque("");
    setFiltreType("");
    setPrixMax("");
    setResetKey((k) => k + 1);
    setPage(1);
  }

  async function accepter(vente: VenteVehicule) {
    return action.run(async () => {
      await api(ventesVehiculesRoutes.accepter(vente.id), "POST");
      setSelection(null);
      await charger();
      changerOnglet("achats");
    }, "Demande d'achat transmise à la mairie");
  }

  async function annulerVente() {
    if (!venteAAnnuler) return;
    const ok = await annulation.run(async () => {
      await api(ventesVehiculesRoutes.annuler(venteAAnnuler.id), "POST");
      setSelection(null);
      await charger();
    }, "Vente annulée");
    if (ok) setVenteAAnnuler(null);
  }

  const actionsDetail = (vente: VenteVehicule, ongletDetail: Onglet) => {
    if (ongletDetail === "marche" && (!statutVente(vente) || statutVente(vente) === "en_vente")) {
      return (
        <>
          <button
            type="button"
            onClick={() => void accepter(vente)}
            disabled={!peutAccepter || action.pending}
            title={
              !peutAccepter ? "La permission de modifier les ventes est nécessaire." : undefined
            }
            className="btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 sm:w-auto disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check className="size-4 shrink-0" />
            Demander l&apos;achat
          </button>
          {!peutAccepter && (
            <p className="text-xs text-text-muted">Permission de demande d&apos;achat manquante.</p>
          )}
        </>
      );
    }
    if (ongletDetail === "ventes" && venteActive(vente)) {
      return (
        <button
          type="button"
          onClick={() => setVenteAAnnuler(vente)}
          disabled={!peutAnnuler || annulation.pending}
          className="btn-danger inline-flex min-h-11 w-full items-center justify-center gap-2 sm:w-auto disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="size-4 shrink-0" />
          Annuler la vente
        </button>
      );
    }
    return undefined;
  };

  if (!voit) {
    return (
      <p className="alert-info">
        L&apos;accès aux ventes de véhicules n&apos;est pas ouvert pour votre compte.
      </p>
    );
  }

  const venteDetaillee = selection
    ? detail && detail.id === selection.vente.id
      ? detail.vente
      : selection.vente
    : null;

  return (
    <div className="space-y-3">
      {/* En-tête compact */}
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-primary sm:text-2xl">Ventes de véhicules</h1>
        <p className="mt-0.5 text-sm text-text-muted">
          Consultez les annonces et suivez vos ventes et achats.
        </p>
      </div>

      {/* Onglets à gauche, KPI à droite sur PC ; onglets pleine largeur et KPI dessous sur mobile */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Ventes de véhicules"
          className="grid grid-cols-3 gap-1 rounded-[var(--radius-md)] border border-border bg-background p-1 sm:flex sm:shrink-0"
        >
          {ONGLETS.map(({ key, label, court }) => {
            const actif = key === onglet;
            const count = compteDe(key);
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={actif}
                onClick={() => changerOnglet(key)}
                className={`inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] px-1.5 py-1.5 text-xs font-semibold transition-colors sm:gap-2 sm:px-3 sm:text-sm ${
                  actif
                    ? "bg-primary text-white shadow-sm"
                    : "text-text-muted hover:bg-surface hover:text-text-main"
                }`}
              >
                <span className="sm:hidden">{court}</span>
                <span className="hidden sm:inline">{label}</span>
                {count !== undefined && (
                  <span
                    className={`min-w-5 rounded-[var(--radius-sm)] px-1 py-0.5 text-center text-[11px] font-bold ${
                      actif ? "bg-white/25" : "bg-primary/10 text-primary"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex min-w-0 items-stretch gap-1.5 sm:flex-none sm:items-center sm:gap-2">
          {onglet === "marche" && !marche.loading && !marche.error && (
            <ChipKpi
              valeur={`${annonces.length} ${annonces.length > 1 ? "véhicules" : "véhicule"}`}
            />
          )}
          {onglet === "ventes" &&
            kpiVentes.map((item) => (
              <ChipKpi key={item.label} label={item.label} valeur={String(item.valeur)} />
            ))}
          {onglet === "achats" &&
            kpiDemandes.map((item) => (
              <ChipKpi key={item.label} label={item.label} valeur={String(item.valeur)} />
            ))}
        </div>
      </div>

      {/* Onglet Véhicules en vente : catalogue des autres propriétaires */}
      {onglet === "marche" && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative min-w-0 flex-1 sm:min-w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={recherche}
                onChange={(e) => {
                  setRecherche(e.target.value);
                  setPage(1);
                }}
                placeholder="Rechercher (immat., marque, modèle, vendeur…)"
                aria-label="Rechercher une annonce"
                className="input-field pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1 sm:items-center">
              {optionsMarques.length > 0 && (
                <div className="min-w-0 sm:w-40">
                  <SelectSearchable
                    key={`marque-${resetKey}`}
                    name="filtre-marque"
                    ariaLabel="Filtrer par marque"
                    placeholder="Marque"
                    options={optionsMarques}
                    defaultValue={filtreMarque}
                    onChange={(v) => {
                      setFiltreMarque(v);
                      setPage(1);
                    }}
                  />
                </div>
              )}
              {optionsTypes.length > 0 && (
                <div className="min-w-0 sm:w-40">
                  <SelectSearchable
                    key={`type-${resetKey}`}
                    name="filtre-type"
                    ariaLabel="Filtrer par type"
                    placeholder="Type"
                    options={optionsTypes}
                    defaultValue={filtreType}
                    onChange={(v) => {
                      setFiltreType(v);
                      setPage(1);
                    }}
                  />
                </div>
              )}
              <div className="min-w-0 sm:w-36">
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={prixMax}
                  onChange={(e) => {
                    setPrixMax(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Prix max (Ar)"
                  aria-label="Prix maximum en ariary"
                  className="input-field"
                />
              </div>
              <div className="min-w-0 sm:w-40">
                <SelectSearchable
                  name="tri-ventes"
                  ariaLabel="Trier les annonces"
                  options={TRIS}
                  defaultValue={tri}
                  onChange={(v) => {
                    setTri(v as Tri);
                    setPage(1);
                  }}
                />
              </div>
              {filtresActifs && (
                <button
                  type="button"
                  onClick={reinitialiserFiltres}
                  className="col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-border bg-surface px-3 text-xs font-semibold text-text-main transition-colors hover:border-primary hover:text-primary sm:col-span-1 sm:min-h-0 sm:py-2"
                >
                  <RotateCcw className="size-3.5 shrink-0" />
                  Réinitialiser
                </button>
              )}
            </div>
          </div>

          {marche.error ? (
            <p className="alert-error break-words">{marche.error}</p>
          ) : marche.loading && marche.rows.length === 0 ? (
            <SqueletteCatalogue />
          ) : annoncesBase.length === 0 ? (
            <EtatVide
              icon={Tag}
              phrase="Aucun véhicule d'un autre propriétaire n'est en vente pour le moment."
            />
          ) : annonces.length === 0 ? (
            <EtatVide
              icon={Search}
              phrase="Aucune annonce ne correspond à vos filtres."
              action={
                <button
                  type="button"
                  onClick={reinitialiserFiltres}
                  className="btn-primary inline-flex min-h-10 items-center justify-center gap-2"
                >
                  <RotateCcw className="size-4 shrink-0" />
                  Réinitialiser les filtres
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {lignesPage.map((vente) => (
                  <AnnonceVente
                    key={vente.id}
                    vente={vente}
                    moi={moi}
                    peutDemander={peutAccepter}
                    enCours={action.pending}
                    onOuvrir={() => setSelection({ onglet: "marche", vente })}
                    onDemander={() => void accepter(vente)}
                  />
                ))}
              </div>
              <PaginationVentes
                page={pageCourante}
                pageCount={pageCount}
                onChange={setPage}
              />
            </>
          )}
        </div>
      )}

      {/* Onglet Mes ventes : véhicules du connecté mis en vente */}
      {onglet === "ventes" && (
        <div className="space-y-3">
          {ventes.error ? (
            <p className="alert-error break-words">{ventes.error}</p>
          ) : ventes.loading && ventes.rows.length === 0 ? (
            <SqueletteSuivi />
          ) : ventes.rows.length === 0 ? (
            <EtatVide
              icon={Tag}
              phrase="Vous n'avez pas encore mis de véhicule en vente."
              action={
                <Link
                  href="/proprietaire/espace/vehicules"
                  className="btn-primary inline-flex min-h-11 items-center justify-center gap-2"
                >
                  Voir mes véhicules
                </Link>
              }
            />
          ) : (
            <>
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {lignesPage.map((vente) => (
                  <LigneVente
                    key={vente.id}
                    vente={vente}
                    onglet="ventes"
                    moi={moi}
                    onOuvrir={() => setSelection({ onglet: "ventes", vente })}
                    onAnnuler={() => setVenteAAnnuler(vente)}
                    annulationPossible={peutAnnuler && venteActive(vente)}
                  />
                ))}
              </ul>
              <PaginationVentes
                page={pageCourante}
                pageCount={pageCount}
                onChange={setPage}
              />
            </>
          )}
        </div>
      )}

      {/* Onglet Mes demandes d'achat : demandes envoyées par le connecté */}
      {onglet === "achats" && (
        <div className="space-y-3">
          {achats.error ? (
            <p className="alert-error break-words">{achats.error}</p>
          ) : achats.loading && achats.rows.length === 0 ? (
            <SqueletteSuivi />
          ) : achats.rows.length === 0 ? (
            <EtatVide
              icon={Info}
              phrase="Vous n'avez encore envoyé aucune demande d'achat."
              action={
                <button
                  type="button"
                  onClick={() => changerOnglet("marche")}
                  className="btn-primary inline-flex min-h-11 items-center justify-center gap-2"
                >
                  Voir les véhicules en vente
                </button>
              }
            />
          ) : (
            <>
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {lignesPage.map((vente) => (
                  <LigneVente
                    key={vente.id}
                    vente={vente}
                    onglet="achats"
                    moi={moi}
                    onOuvrir={() => setSelection({ onglet: "achats", vente })}
                  />
                ))}
              </ul>
              <PaginationVentes
                page={pageCourante}
                pageCount={pageCount}
                onChange={setPage}
              />
            </>
          )}
        </div>
      )}

      {selection && venteDetaillee && (
        <DetailVente
          vente={venteDetaillee}
          onglet={selection.onglet}
          moi={moi}
          onFermer={() => setSelection(null)}
          actions={actionsDetail(venteDetaillee, selection.onglet)}
        />
      )}

      <ConfirmDialog
        open={venteAAnnuler !== null}
        title="Annuler la vente"
        message={
          <>
            Retirer <strong>{venteAAnnuler ? nomVehiculeVente(venteAAnnuler) : ""}</strong> des
            ventes en cours ?
          </>
        }
        confirmLabel="Annuler la vente"
        onConfirm={annulerVente}
        onClose={() => setVenteAAnnuler(null)}
      />
    </div>
  );
}

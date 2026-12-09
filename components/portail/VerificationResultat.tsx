"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Car,
  Contact,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import PhotoAgrandie from "@/components/PhotoAgrandie";
import ControleRapideForm from "@/components/portail/ControleRapideForm";
import { Avatar, StatusBadge } from "@/components/ui";
import { fichierUrl, formatDate } from "@/lib/api";
import { peutFaire } from "@/lib/espaces";
import { useAuthStore } from "@/stores";
import {
  CIBLES_QR_CODE,
  STATUTS_CIRCULATION_SCAN,
  type QrCodeScanResult,
  type StatutCirculationScan,
} from "@/types";

const BANDEAUX: Record<
  StatutCirculationScan,
  { border: string; header: string; icon: typeof ShieldCheck }
> = {
  autorise: {
    border: "border-secondary",
    header: "bg-secondary text-white",
    icon: ShieldCheck,
  },
  a_renouveler: {
    border: "border-accent",
    header: "bg-accent text-on-accent",
    icon: AlertTriangle,
  },
  non_autorise: {
    border: "border-danger",
    header: "bg-danger text-white",
    icon: ShieldAlert,
  },
};

function nomPersonne(p?: { nom?: string | null; prenom?: string | null } | string | null) {
  if (!p) return null;
  if (typeof p === "string") return p;
  return `${p.prenom ?? ""} ${(p.nom ?? "").toUpperCase()}`.trim() || null;
}

type Props = {
  data: QrCodeScanResult;
  code: string;
  onBack?: () => void;
};

export default function VerificationResultat({ data, code, onBack }: Props) {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);

  const estAgentConnecte = Boolean(
    hydrated &&
      token &&
      user &&
      user.role !== "proprietaire" &&
      user.role !== "chauffeur" &&
      (peutFaire(user, "controles", "creer") ||
        user.role === "agent_police" ||
        user.role === "super_admin"),
  );
  const cibleType = data.cible_type ?? data.qr_code?.cible_type;
  const cibleId = data.cible_id ?? data.qr_code?.cible_id;
  const statutCirculation: StatutCirculationScan =
    data.statut_circulation && data.statut_circulation in STATUTS_CIRCULATION_SCAN
      ? data.statut_circulation
      : data.autorise === false
        ? "non_autorise"
        : "autorise";
  const infoStatut = STATUTS_CIRCULATION_SCAN[statutCirculation];
  const bandeau = BANDEAUX[statutCirculation];
  const BandeauIcon = bandeau.icon;

  const photoChemin =
    data.photo_chemin ??
    data.cible?.photo_chemin ??
    data.vehicule?.photo_chemin ??
    (typeof data.chauffeur === "object" ? data.chauffeur?.photo_chemin : null) ??
    (typeof data.proprietaire === "object" ? data.proprietaire?.photo_chemin : null);
  const photoUrl = fichierUrl(photoChemin);
  const immatriculation =
    data.immatriculation ?? data.vehicule?.immatriculation ?? data.cible?.immatriculation;
  const modele = [data.vehicule?.marque ?? data.cible?.marque, data.vehicule?.modele ?? data.cible?.modele]
    .filter(Boolean)
    .join(" ");
  const typeVehiculeNom =
    data.vehicule?.type_vehicule_nom ?? data.cible?.type_vehicule_nom;
  const nomCible =
    nomPersonne(data.cible) ??
    nomPersonne(data.chauffeur) ??
    data.cible?.identifiant ??
    immatriculation ??
    "—";
  const proprietaireTexte =
    data.proprietaire_nom ??
    nomPersonne(data.proprietaire) ??
    (cibleType === "proprietaire" ? nomPersonne(data.cible) : null) ??
    "—";
  const chauffeurTexte =
    data.chauffeur_nom ??
    nomPersonne(data.chauffeur) ??
    (cibleType === "chauffeur" ? nomPersonne(data.cible) : null) ??
    "Aucun chauffeur affecté";
  const dateExpiration = data.date_expiration ?? data.qr_code?.date_expiration ?? null;

  const vehiculeId =
    data.vehicule_id ?? data.vehicule?.id ?? (cibleType === "vehicule" ? cibleId : undefined);
  const typeVehiculeId =
    data.type_vehicule_id ??
    data.vehicule?.type_vehicule_id ??
    data.vehicule?.type_id ??
    (cibleType === "vehicule" ? (data.cible?.type_vehicule_id ?? data.cible?.type_id) : undefined) ??
    undefined;
  const chauffeurId =
    data.chauffeur_id ??
    (typeof data.chauffeur === "object" ? data.chauffeur?.id : undefined) ??
    (cibleType === "chauffeur" ? cibleId : undefined);
  const proprietaireId =
    data.proprietaire_id ??
    (typeof data.proprietaire === "object" ? data.proprietaire?.id : undefined) ??
    (cibleType === "proprietaire" ? cibleId : undefined);

  return (
    <div className="w-full">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour aux résultats
        </button>
      )}
      <section className={`overflow-hidden border-2 ${bandeau.border}`}>
        <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-4 ${bandeau.header}`}>
          <div className="flex items-center gap-3">
            <BandeauIcon className="size-7 shrink-0" />
            <div>
              <h1 className="text-lg font-bold tracking-wide">{infoStatut.bandeau}</h1>
              <p className="text-xs opacity-90">
                {cibleType ? CIBLES_QR_CODE[cibleType] : "Contrôle"}
                {data.cible?.identifiant && ` · ${data.cible.identifiant}`}
              </p>
            </div>
          </div>
          <StatusBadge tone={infoStatut.tone} label={infoStatut.label} />
        </div>

        <div className="space-y-5 p-5">
          {data.alertes && data.alertes.length > 0 && (
            <div className="rounded-md border border-danger/30 bg-danger/5 p-3.5">
              <p className="card-title mb-1.5 flex items-center gap-2 text-danger">
                <AlertTriangle className="size-4" />
                Alertes relevées
              </p>
              <ul className="space-y-1 text-sm text-text-main">
                {data.alertes.map((alerte, idx) => (
                  <li key={idx}>• {alerte}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center gap-4">
            <PhotoAgrandie src={photoUrl} alt={nomCible}>
              <Avatar
                label={nomCible}
                photo={photoUrl}
                icon={cibleType === "vehicule" ? <Car className="size-7" /> : <UserRound className="size-7" />}
                className="size-20"
              />
            </PhotoAgrandie>
            <div className="min-w-0 flex-1">
              {immatriculation ? (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Immatriculation
                  </p>
                  <p className="text-2xl font-bold text-primary">{immatriculation}</p>
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {cibleType ? CIBLES_QR_CODE[cibleType] : "Identité"}
                  </p>
                  <p className="text-xl font-bold text-primary">{nomCible}</p>
                </>
              )}
              {modele && <p className="text-sm text-text-muted">{modele}</p>}
              {typeVehiculeNom && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                  {typeVehiculeNom}
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-3 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3.5 py-2.5 text-sm">
              <span className="flex shrink-0 items-center gap-2 text-text-muted">
                <UserRound className="size-4 text-primary" />
                Propriétaire
              </span>
              <span className="text-right font-semibold text-text-main">{proprietaireTexte}</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3.5 py-2.5 text-sm">
              <span className="flex shrink-0 items-center gap-2 text-text-muted">
                <Contact className="size-4 text-primary" />
                Chauffeur
              </span>
              <span className="text-right font-semibold text-text-main">{chauffeurTexte}</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3.5 py-2.5 text-sm">
              <span className="flex shrink-0 items-center gap-2 text-text-muted">
                <CalendarDays className="size-4 text-primary" />
                Expiration QR
              </span>
              <span className="text-right font-semibold text-text-main">
                {dateExpiration ? formatDate(dateExpiration) : "Sans expiration"}
              </span>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            {estAgentConnecte ? (
              <ControleRapideForm
                typeControle="qr_scan"
                defaultResultat={statutCirculation}
                vehiculeId={vehiculeId}
                typeVehiculeId={typeVehiculeId ?? undefined}
                chauffeurId={chauffeurId}
                proprietaireId={proprietaireId}
                referenceCode={code}
              />
            ) : (
              <Link
                href={`/login?mode=agent&next=${encodeURIComponent(`/scan/${code}`)}`}
                className="btn-primary flex w-full items-center justify-center gap-2"
              >
                <LogIn className="size-4" />
                Se connecter pour contrôler
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

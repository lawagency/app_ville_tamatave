"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  Car,
  Contact,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  WifiOff,
} from "lucide-react";
import PhotoAgrandie from "@/components/PhotoAgrandie";
import ControleRapideForm from "@/components/portail/ControleRapideForm";
import Skeleton from "@/components/Skeleton";
import { Avatar, StatusBadge } from "@/components/ui";
import { fichierUrl, formatDate } from "@/lib/api";
import { peutFaire } from "@/lib/espaces";
import { cacheQrScan, getCachedQrScan } from "@/lib/offlineControl";
import { useAuthStore, useOfflineStore } from "@/stores";
import {
  CIBLES_QR_CODE,
  STATUTS_CIRCULATION_SCAN,
  type QrCodeScanResult,
  type StatutCirculationScan,
} from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
import { qrCodesRoutes } from "@/lib/apiRoutes";

function nomPersonne(p?: { nom?: string | null; prenom?: string | null } | string | null) {
  if (!p) return null;
  if (typeof p === "string") return p;
  return `${p.prenom ?? ""} ${(p.nom ?? "").toUpperCase()}`.trim() || null;
}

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

function ScanClient({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const online = useOfflineStore((s) => s.online);

  const [loading, setLoading] = useState(true);
  const [scanData, setScanData] = useState<QrCodeScanResult | null>(null);
  const [erreurTexte, setErreurTexte] = useState<string | null>(null);
  const [erreurVerification, setErreurVerification] = useState(false);
  const [depuisCache, setDepuisCache] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    let annule = false;

    async function charger() {
      setLoading(true);
      setErreurTexte(null);
      setErreurVerification(false);
      setDepuisCache(false);

      // Si hors-ligne d'emblée : lecture directe depuis IndexedDB
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const cached = await getCachedQrScan(code);
        if (annule) return;
        if (cached) {
          setScanData(cached);
          setDepuisCache(true);
        } else {
          setScanData(null);
          setErreurTexte("Mode hors-ligne : ce QR code n'est pas encore en cache local.");
        }
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${API_URL}${qrCodesRoutes.scan(encodeURIComponent(code))}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        const data = (await res.json().catch(() => null)) as QrCodeScanResult | null;
        if (annule) return;

        if (!res.ok || !data) {
          if (res.status >= 500) {
            setScanData(null);
            setErreurVerification(true);
            setErreurTexte("Le service de vérification est momentanément indisponible. Réessayez plus tard.");
            return;
          }
          const msg = Array.isArray(data?.message)
            ? data.message.join(", ")
            : (data?.message ?? `QR code invalide ou introuvable (${res.status})`);
          setScanData(data);
          setErreurTexte(msg);
          return;
        }

        const statut = data.statut ?? data.qr_code?.statut;
        if (statut === "revoque" || statut === "expire" || data.valide === false) {
          setScanData(data);
          setErreurTexte(
            data.motif_revocation ??
              data.qr_code?.motif_revocation ??
              data.message ??
              (statut === "revoque"
                ? "Ce QR code a été révoqué par la mairie."
                : statut === "expire"
                  ? "Ce QR code est expiré."
                  : "QR code invalide."),
          );
          return;
        }

        setScanData(data);
        await cacheQrScan(code, data);
      } catch {
        // Coupure réseau pendant le chargement : repli sur le cache IndexedDB
        const cached = await getCachedQrScan(code);
        if (annule) return;
        if (cached) {
          setScanData(cached);
          setDepuisCache(true);
        } else {
          setScanData(null);
          setErreurVerification(true);
          setErreurTexte("Impossible de joindre le serveur de vérification.");
        }
      } finally {
        if (!annule) setLoading(false);
      }
    }

    void charger();
    return () => {
      annule = true;
    };
  }, [code, hydrated, token]);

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

  const cibleType = scanData?.cible_type ?? scanData?.qr_code?.cible_type;
  const cibleId = scanData?.cible_id ?? scanData?.qr_code?.cible_id;
  const identifiantCible =
    scanData?.cible?.identifiant ??
    scanData?.vehicule?.identifiant ??
    (typeof scanData?.chauffeur === "object" ? scanData.chauffeur?.identifiant : null) ??
    (typeof scanData?.proprietaire === "object" ? scanData.proprietaire?.identifiant : null);

  const statutCirculation: StatutCirculationScan =
    scanData?.statut_circulation && scanData.statut_circulation in STATUTS_CIRCULATION_SCAN
      ? scanData.statut_circulation
      : scanData?.autorise === false
        ? "non_autorise"
        : "autorise";

  const infoStatut = STATUTS_CIRCULATION_SCAN[statutCirculation];
  const bandeau = BANDEAUX[statutCirculation];
  const BandeauIcon = bandeau.icon;

  const photoChemin =
    scanData?.photo_chemin ??
    scanData?.cible?.photo_chemin ??
    scanData?.vehicule?.photo_chemin ??
    (typeof scanData?.chauffeur === "object" ? scanData?.chauffeur?.photo_chemin : null) ??
    (typeof scanData?.proprietaire === "object" ? scanData?.proprietaire?.photo_chemin : null);
  const photoUrl = fichierUrl(photoChemin);

  const immatriculation =
    scanData?.immatriculation ??
    scanData?.vehicule?.immatriculation ??
    scanData?.cible?.immatriculation;

  const modele = [
    scanData?.vehicule?.marque ?? scanData?.cible?.marque,
    scanData?.vehicule?.modele ?? scanData?.cible?.modele,
  ]
    .filter(Boolean)
    .join(" ");

  const nomCible =
    nomPersonne(scanData?.cible) ??
    nomPersonne(scanData?.chauffeur) ??
    scanData?.cible?.identifiant ??
    immatriculation ??
    "—";

  const proprietaireTexte =
    scanData?.proprietaire_nom ??
    nomPersonne(scanData?.proprietaire) ??
    (cibleType === "proprietaire" ? nomPersonne(scanData?.cible) : null) ??
    "—";

  const chauffeurTexte =
    scanData?.chauffeur_nom ??
    nomPersonne(scanData?.chauffeur) ??
    (cibleType === "chauffeur" ? nomPersonne(scanData?.cible) : null) ??
    "Aucun chauffeur affecté";

  const dateExpiration = scanData?.date_expiration ?? scanData?.qr_code?.date_expiration ?? null;
  const alertes = Array.isArray(scanData?.alertes) ? scanData.alertes : [];

  const vehiculeId =
    scanData?.vehicule_id ??
    scanData?.vehicule?.id ??
    (cibleType === "vehicule" ? cibleId : undefined);
  const chauffeurId =
    scanData?.chauffeur_id ??
    (typeof scanData?.chauffeur === "object" ? scanData?.chauffeur?.id : undefined) ??
    (cibleType === "chauffeur" ? cibleId : undefined);
  const proprietaireId =
    scanData?.proprietaire_id ??
    (typeof scanData?.proprietaire === "object" ? scanData?.proprietaire?.id : undefined) ??
    (cibleType === "proprietaire" ? cibleId : undefined);

  const blocControle = estAgentConnecte ? (
    <ControleRapideForm
      typeControle="qr_scan"
      defaultResultat={erreurTexte ? "non_autorise" : statutCirculation}
      vehiculeId={vehiculeId}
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
  );

  return (
    <div className="mx-auto w-full max-w-lg px-6 py-4 sm:py-6">
      {(!online || depuisCache) && (
        <p className="alert-info mb-4 flex items-center gap-2">
          <WifiOff className="size-4 shrink-0" />
          {depuisCache
            ? "Données affichées depuis le cache local (Mode Hors-ligne)."
            : "Connexion perdue — affichage en mode hors-ligne."}
        </p>
      )}

      {loading ? (
        <div className="card space-y-4">
          <Skeleton className="h-14 w-full" />
          <div className="flex items-center gap-4">
            <Skeleton className="size-20 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-52" />
            </div>
          </div>
          <Skeleton className="h-24 w-full" />
        </div>
      ) : erreurTexte ? (
        <section className="card overflow-hidden border-2 border-danger p-0">
          <div className="flex items-center gap-3 bg-danger px-5 py-4 text-white">
            <ShieldAlert className="size-7 shrink-0" />
            <div>
              <h1 className="text-lg font-bold tracking-wide">
                {erreurVerification ? "VÉRIFICATION INDISPONIBLE" : "QR CODE INVALIDE"}
              </h1>
              <p className="text-xs opacity-90">Code {code}</p>
            </div>
          </div>
          <div className="space-y-4 p-5">
            <p className="alert-error">{erreurTexte}</p>
            {(scanData?.date_revocation || scanData?.qr_code?.date_revocation) && (
              <p className="text-xs text-text-muted">
                Révoqué le{" "}
                {formatDate(scanData.date_revocation ?? scanData.qr_code?.date_revocation)}
              </p>
            )}
          </div>
        </section>
      ) : (
        <section className={`card overflow-hidden border-2 p-0 ${bandeau.border}`}>
          <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-4 ${bandeau.header}`}>
            <div className="flex items-center gap-3">
              <BandeauIcon className="size-7 shrink-0" />
              <div>
                <h1 className="text-lg font-bold tracking-wide">{infoStatut.bandeau}</h1>
                <p className="text-xs opacity-90">
                  {cibleType ? CIBLES_QR_CODE[cibleType] : "Contrôle"}
                  {identifiantCible && ` · ${identifiantCible}`}
                </p>
              </div>
            </div>
            <StatusBadge tone={infoStatut.tone} label={infoStatut.label} />
          </div>

          <div className="space-y-5 p-5">
            {alertes.length > 0 && (
              <div className="rounded-md border border-danger/30 bg-danger/5 p-3.5">
                <p className="card-title mb-1.5 flex items-center gap-2 text-danger">
                  <AlertTriangle className="size-4" />
                  Alertes relevées
                </p>
                <ul className="space-y-1 text-sm text-text-main">
                  {alertes.map((alerte, idx) => (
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
                  icon={
                    cibleType === "vehicule" ? (
                      <Car className="size-7" />
                    ) : (
                      <UserRound className="size-7" />
                    )
                  }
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
              </div>
            </div>

            <div className="grid gap-3 border-t border-border pt-4">
              <div className="flex items-center justify-between rounded-md border border-border bg-background px-3.5 py-2.5 text-sm">
                <span className="flex items-center gap-2 text-text-muted">
                  <UserRound className="size-4 text-primary" />
                  Propriétaire
                </span>
                <span className="font-semibold text-text-main">{proprietaireTexte}</span>
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-background px-3.5 py-2.5 text-sm">
                <span className="flex items-center gap-2 text-text-muted">
                  <Contact className="size-4 text-primary" />
                  Chauffeur
                </span>
                <span className="font-semibold text-text-main">{chauffeurTexte}</span>
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-background px-3.5 py-2.5 text-sm">
                <span className="flex items-center gap-2 text-text-muted">
                  <CalendarDays className="size-4 text-primary" />
                  Expiration QR
                </span>
                <span className="font-semibold text-text-main">
                  {dateExpiration ? formatDate(dateExpiration) : "Sans expiration"}
                </span>
              </div>
            </div>

            <div className="border-t border-border pt-4">{blocControle}</div>
          </div>
        </section>
      )}
    </div>
  );
}

export default ScanClient;
"use client";

import { use, useEffect, useState } from "react";
import { ShieldAlert, WifiOff } from "lucide-react";
import VerificationResultat from "@/components/portail/VerificationResultat";
import Skeleton from "@/components/Skeleton";
import { formatDate } from "@/lib/api";
import { cacheQrScan, getCachedQrScan } from "@/lib/offlineControl";
import { useAuthStore, useOfflineStore } from "@/stores";
import type { QrCodeScanResult } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
import { qrCodesRoutes } from "@/lib/apiRoutes";

function ScanClient({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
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

  return (
    <div className="mx-auto w-full max-w-4xl px-0 py-0 sm:px-6 sm:py-6">
      {(!online || depuisCache) && (
        <p className="alert-info mb-4 flex items-center gap-2">
          <WifiOff className="size-4 shrink-0" />
          {depuisCache
            ? "Données affichées depuis le cache local (Mode Hors-ligne)."
            : "Connexion perdue — affichage en mode hors-ligne."}
        </p>
      )}

      {loading ? (
        <div className="space-y-4">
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
        <section className="overflow-hidden border-y-2 border-danger lg:border-2">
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
      ) : scanData ? (
        <VerificationResultat data={scanData} code={code} />
      ) : null}
    </div>
  );
}

export default ScanClient;
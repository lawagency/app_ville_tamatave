"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import VerificationResultat from "@/components/portail/VerificationResultat";
import Skeleton from "@/components/Skeleton";
import { qrCodesRoutes } from "@/lib/apiRoutes";
import type { QrCodeScanResult } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const TYPES_CIBLES = ["vehicule", "chauffeur", "proprietaire"] as const;
type TypeCible = (typeof TYPES_CIBLES)[number];

export default function RechercheDetailClient({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [data, setData] = useState<QrCodeScanResult | null>(null);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const typeValide = TYPES_CIBLES.includes(type as TypeCible);
  const idValide = /^\d+$/.test(id) && Number(id) > 0;
  const query = searchParams.get("q") ?? "";

  useEffect(() => {
    if (!typeValide || !idValide) return;

    let annule = false;
    async function charger() {
      try {
        const response = await fetch(
          `${API_URL}${qrCodesRoutes.cible(type, id)}`,
        );
        const result = (await response.json().catch(() => null)) as
          | QrCodeScanResult
          | { message?: string }
          | null;
        if (annule) return;
        if (!response.ok || !result) {
          setError(
            (result && "message" in result && result.message) ||
              `Impossible de charger cette fiche (${response.status}).`,
          );
          return;
        }
        setData(result as QrCodeScanResult);
      } catch {
        if (!annule) setError("Impossible de joindre le serveur de vérification.");
      } finally {
        if (!annule) setLoading(false);
      }
    }

    void charger();
    return () => {
      annule = true;
    };
  }, [type, id, typeValide, idValide]);

  if (!typeValide || !idValide) {
    return (
      <div className="mx-auto w-full max-w-lg px-0 py-0 sm:px-6 sm:py-6">
        <section className="border-y-2 border-danger p-5 lg:border-2">
          <h1 className="text-lg font-bold text-danger">Fiche introuvable</h1>
          <p className="mt-2 text-sm text-text-main">Cette fiche de recherche est invalide.</p>
        </section>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-lg px-0 py-0 sm:px-6 sm:py-6">
        <div className="space-y-4 p-5">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto w-full max-w-lg px-0 py-0 sm:px-6 sm:py-6">
        <section className="border-y-2 border-danger p-5 lg:border-2">
          <h1 className="text-lg font-bold text-danger">Fiche introuvable</h1>
          <p className="mt-2 text-sm text-text-main">{error ?? "Aucune donnée reçue."}</p>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg px-0 py-0 sm:px-6 sm:py-6">
      <VerificationResultat
        data={data}
        code={data.code ?? `${type}-${id}`}
        onBack={() => {
          router.push(`/recherche${query ? `?q=${encodeURIComponent(query)}` : ""}`);
        }}
      />
    </div>
  );
}

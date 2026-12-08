"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ControleFormFields, {
  CONTROLE_NUMBER_FIELDS,
} from "@/components/controles/ControleFormFields";
import LoadingButton from "@/components/LoadingButton";
import { PageHeader } from "@/components/ui";
import { readForm } from "@/lib/api";
import { peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import { serialiserAnomalies } from "@/lib/useMotifsAnomalies";
import { useAuthStore, useControlesStore, useUnitesControleStore } from "@/stores";
import { RESULTATS_CONTROLE, TYPES_CONTROLE, type Anomalie, type Controle } from "@/types";

export default function NouveauControleClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const controles = useControlesStore();
  const unites = useUnitesControleStore((s) => s.items);
  const voitUnites = useAuthStore((s) => peutVoir(s.user, "unites"));

  const typeParam = searchParams.get("type_controle");
  const resultatParam = searchParams.get("resultat");
  const vehiculeId = searchParams.get("vehicule_id") ?? "";
  const chauffeurId = searchParams.get("chauffeur_id") ?? "";
  const proprietaireId = searchParams.get("proprietaire_id") ?? "";
  const codeQr = searchParams.get("code");

  const typeDefaut: Controle["type_controle"] =
    typeParam && typeParam in TYPES_CONTROLE
      ? (typeParam as Controle["type_controle"])
      : codeQr
        ? "qr_scan"
        : "terrain";

  const resultatDefaut: Controle["resultat"] =
    resultatParam && resultatParam in RESULTATS_CONTROLE
      ? (resultatParam as Controle["resultat"])
      : "en_verification";

  const [anomalies, setAnomalies] = useState<Anomalie[]>([]);
  const enregistrement = useAction();

  useEffect(() => {
    if (voitUnites) useUnitesControleStore.getState().fetchAll();
  }, [voitUnites]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const ok = await enregistrement.run(
      () =>
        controles.create({
          ...readForm(form, CONTROLE_NUMBER_FIELDS),
          ...(anomalies.length ? { anomalies: serialiserAnomalies(anomalies) } : {}),
        }),
      "Contrôle enregistré",
    );
    if (ok) router.push("/admin/controles");
  }

  return (
    <>
      <PageHeader
        title="Nouveau contrôle"
        subtitle={
          codeQr
            ? `Suite au scan du QR code ${codeQr}`
            : "Enregistrement d'un nouveau contrôle"
        }
        action={
          <Link href="/admin/controles" className="btn-ghost inline-flex items-center gap-2">
            <ArrowLeft className="size-4" />
            Retour aux contrôles
          </Link>
        }
      />

      <form onSubmit={onSubmit} className="card space-y-6">
        <ControleFormFields
          unites={unites}
          voitUnites={voitUnites}
          anomalies={anomalies}
          onChangeAnomalies={setAnomalies}
          defaults={{
            type_controle: typeDefaut,
            resultat: resultatDefaut,
            vehicule_id: vehiculeId,
            chauffeur_id: chauffeurId,
            proprietaire_id: proprietaireId,
            observations: codeQr ? `Contrôle suite au scan QR ${codeQr}` : "",
          }}
        />

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Link href="/admin/controles" className="btn-ghost">
            Annuler
          </Link>
          <LoadingButton
            type="submit"
            loading={enregistrement.pending}
            className="btn-primary"
          >
            Enregistrer le contrôle
          </LoadingButton>
        </div>
      </form>
    </>
  );
}

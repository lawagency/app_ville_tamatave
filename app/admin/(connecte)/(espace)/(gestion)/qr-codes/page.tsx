"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  Download,
  ExternalLink,
  History,
  Plus,
  QrCode as QrCodeIcon,
  Search,
} from "lucide-react";
import GenererQrCodeModal from "@/components/qr-codes/GenererQrCodeModal";
import HistoriqueScansTab from "@/components/qr-codes/HistoriqueScansTab";
import RevoquerQrCodeModal from "@/components/qr-codes/RevoquerQrCodeModal";
import {
  imageUrlDuQrCode,
  libelleCibleQrCode,
  telechargerImageQrCode,
} from "@/components/qr-codes/qrCodeUtils";
import {
  CellTitle,
  DataTable,
  FilterTabs,
  PageHeader,
  StatusBadge,
  type Column,
} from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/api";
import { peutFaire, peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import {
  useAuthStore,
  useChauffeursStore,
  useProprietairesStore,
  useQrCodesStore,
  useVehiculesStore,
} from "@/stores";
import {
  CIBLES_QR_CODE,
  STATUTS_QR_CODE,
  type QrCode,
  type StatutQrCode,
} from "@/types";

type Onglet = "qr_codes" | "historique";
type Filtre = "tous" | StatutQrCode;

export default function QrCodesPage() {
  const user = useAuthStore((s) => s.user);
  const peutCreer = peutFaire(user, "qr_codes", "creer");
  const peutModifier = peutFaire(user, "qr_codes", "modifier");
  const voitVehicules = peutVoir(user, "vehicules");
  const voitChauffeurs = peutVoir(user, "chauffeurs");
  const voitProprietaires = peutVoir(user, "proprietaires");

  const qrCodes = useQrCodesStore();
  const vehicules = useVehiculesStore((s) => s.items);
  const chauffeurs = useChauffeursStore((s) => s.items);
  const proprietaires = useProprietairesStore((s) => s.items);

  const [onglet, setOnglet] = useState<Onglet>("qr_codes");
  const [qrCodeFiltreId, setQrCodeFiltreId] = useState("");
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [search, setSearch] = useState("");
  const [genererOpen, setGenererOpen] = useState(false);
  const [aRevoquer, setARevoquer] = useState<QrCode | null>(null);
  const telechargement = useAction();

  useEffect(() => {
    void useQrCodesStore.getState().fetchAll();
  }, []);

  useEffect(() => {
    if (voitVehicules) void useVehiculesStore.getState().fetchAll();
    if (voitChauffeurs) void useChauffeursStore.getState().fetchAll();
    if (voitProprietaires) void useProprietairesStore.getState().fetchAll();
  }, [voitVehicules, voitChauffeurs, voitProprietaires]);

  const lookups = { vehicules, chauffeurs, proprietaires };
  const q = search.trim().toLowerCase();

  const trouves = qrCodes.items.filter((item) => {
    if (!q) return true;
    const cible = libelleCibleQrCode(item, lookups);
    const typeLabel = CIBLES_QR_CODE[item.cible_type] ?? item.cible_type;
    return [item.code, typeLabel, cible.titre, cible.sousTitre].some((v) =>
      v?.toLowerCase().includes(q),
    );
  });

  const rows =
    filtre === "tous" ? trouves : trouves.filter((item) => item.statut === filtre);

  function telecharger(qr: QrCode) {
    void telechargement.run(() => telechargerImageQrCode(qr), "Image QR téléchargée");
  }

  function ouvrirHistoriquePour(qr: QrCode) {
    setQrCodeFiltreId(String(qr.id));
    setOnglet("historique");
  }

  const ongletsPrincipaux = (
    <FilterTabs
      value={onglet}
      onChange={(next) => {
        if (next === "qr_codes") setQrCodeFiltreId("");
        setOnglet(next);
      }}
      tabs={[
        { key: "qr_codes", label: "QR codes", count: qrCodes.items.length, tone: "primary" },
        { key: "historique", label: "Historique des scans", tone: "muted" },
      ]}
    />
  );

  const columns: Column<QrCode>[] = [
    {
      label: "Code",
      render: (item) => (
        <CellTitle
          title={item.code}
          subtitle={formatDate(item.created_at)}
          photo={imageUrlDuQrCode(item)}
          icon={<QrCodeIcon className="size-5" />}
        />
      ),
    },
    {
      label: "Type",
      render: (item) => (
        <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
          {CIBLES_QR_CODE[item.cible_type] ?? item.cible_type}
        </span>
      ),
    },
    {
      label: "Cible",
      render: (item) => {
        const cible = libelleCibleQrCode(item, lookups);
        return (
          <div>
            <p className="font-semibold text-text-main">{cible.titre}</p>
            {cible.sousTitre && <p className="text-xs text-text-muted">{cible.sousTitre}</p>}
          </div>
        );
      },
    },
    {
      label: "Statut",
      render: (item) => {
        const info = STATUTS_QR_CODE[item.statut];
        return <StatusBadge tone={info?.tone ?? "muted"} label={info?.label ?? item.statut} />;
      },
    },
    {
      label: "Scans",
      render: (item) => (
        <span className="font-semibold text-text-main">
          {item.nombre_scans ?? item.scans ?? 0}
        </span>
      ),
    },
    {
      label: "Actions",
      align: "right",
      render: (item) => (
        <div
          className="flex items-center justify-end gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => ouvrirHistoriquePour(item)}
            className="icon-btn"
            title="Voir l'historique des scans"
            aria-label="Voir l'historique des scans"
          >
            <History className="size-4" />
          </button>
          <Link
            href={`/scan/${encodeURIComponent(item.code)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="icon-btn"
            title="Ouvrir la page de scan"
            aria-label="Ouvrir la page de scan"
          >
            <ExternalLink className="size-4" />
          </Link>
          <button
            type="button"
            onClick={() => telecharger(item)}
            disabled={telechargement.pending}
            className="btn-ghost inline-flex items-center gap-1.5 px-3 py-1 text-xs"
          >
            <Download className="size-3.5" />
            Télécharger
          </button>
          {peutModifier && item.statut === "actif" && (
            <button
              type="button"
              onClick={() => setARevoquer(item)}
              className="btn-danger inline-flex items-center gap-1.5 text-xs"
            >
              <Ban className="size-3.5" />
              Révoquer
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="QR codes"
        subtitle="Génération, téléchargement, révocation et historique des scans"
        action={
          peutCreer && (
            <button
              onClick={() => setGenererOpen(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="size-4" />
              Générer
            </button>
          )
        }
      />

      {onglet === "historique" ? (
        <HistoriqueScansTab
          qrCodes={qrCodes.items}
          qrCodeFiltreId={qrCodeFiltreId}
          onChangeQrCodeFiltre={setQrCodeFiltreId}
          onglets={ongletsPrincipaux}
        />
      ) : (
        <DataTable
          loading={qrCodes.loading}
          error={qrCodes.error}
          rows={rows}
          toolbar={
            <div className="flex flex-wrap items-center justify-between gap-4">
              {ongletsPrincipaux}
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={filtre}
                  onChange={(e) => setFiltre(e.target.value as Filtre)}
                  aria-label="Filtrer par statut"
                  className="input-field w-auto"
                >
                  <option value="tous">Tous les statuts</option>
                  <option value="actif">Actifs</option>
                  <option value="revoque">Révoqués</option>
                  <option value="expire">Expirés</option>
                </select>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher par code, cible, immat…"
                    className="input-field pl-9"
                  />
                </div>
              </div>
            </div>
          }
          columns={columns}
          renderDetails={(item) => {
            const imgUrl = imageUrlDuQrCode(item);
            const cible = libelleCibleQrCode(item, lookups);
            const scans = item.nombre_scans ?? item.scans ?? 0;
            return (
              <div className="flex flex-wrap items-start gap-6 whitespace-normal text-sm">
                {imgUrl && (
                  <div className="rounded-md border border-border bg-surface p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- image générée par l'API */}
                    <img
                      src={imgUrl}
                      alt={`QR code ${item.code}`}
                      className="size-28 object-contain"
                    />
                  </div>
                )}
                <div className="grid flex-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1">
                    <p className="card-title mb-1">QR code</p>
                    <p>
                      <span className="text-text-muted">Code : </span>
                      <code>{item.code}</code>
                    </p>
                    <p>
                      <span className="text-text-muted">Cible : </span>
                      <span className="font-semibold">{cible.titre}</span>
                    </p>
                    <p>
                      <span className="text-text-muted">Scans : </span>
                      {scans}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="card-title mb-1">Validité</p>
                    <p>
                      <span className="text-text-muted">Créé le : </span>
                      {formatDateTime(item.created_at)}
                    </p>
                    <p>
                      <span className="text-text-muted">Expiration : </span>
                      {item.date_expiration
                        ? formatDateTime(item.date_expiration)
                        : "Sans expiration"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="card-title mb-1">Révocation</p>
                    {item.statut === "revoque" ? (
                      <>
                        <p>
                          <span className="text-text-muted">Date : </span>
                          {formatDateTime(item.date_revocation)}
                        </p>
                        <p>
                          <span className="text-text-muted">Motif : </span>
                          {item.motif_revocation || "Non précisé"}
                        </p>
                      </>
                    ) : (
                      <p className="text-text-muted">Aucune révocation</p>
                    )}
                  </div>
                </div>
              </div>
            );
          }}
        />
      )}

      <GenererQrCodeModal open={genererOpen} onClose={() => setGenererOpen(false)} />

      <RevoquerQrCodeModal qrCode={aRevoquer} onClose={() => setARevoquer(null)} />
    </>
  );
}

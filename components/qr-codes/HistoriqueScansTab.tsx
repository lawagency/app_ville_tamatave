"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { DataTable, StatusBadge, type Column } from "@/components/ui";
import { api, formatDateTime } from "@/lib/api";
import { qrCodesRoutes } from "@/lib/apiRoutes";
import { CIBLES_QR_CODE, type QrCode, type QrConsultation } from "@/types";

type Props = {
  qrCodes: QrCode[];
  qrCodeFiltreId: string;
  onChangeQrCodeFiltre: (id: string) => void;
  onglets: React.ReactNode;
};

type ApiConsultations = QrConsultation[] | { data?: QrConsultation[] };

function nomAgent(c: QrConsultation) {
  if (c.agent_nom) return c.agent_nom;
  const userNom = [c.utilisateur_prenom ?? c.user_prenom, (c.utilisateur_nom ?? c.user_nom)?.toUpperCase()]
    .filter(Boolean)
    .join(" ");
  const unite = c.corps_controle_nom ?? c.unite_nom;
  if (userNom && unite) return `${userNom} (${unite})`;
  return userNom || unite || "—";
}

function tonProfil(profil?: string | null) {
  const p = (profil ?? "").toLowerCase();
  if (p.includes("police") || p.includes("controle")) return "primary" as const;
  if (p.includes("mairie") || p.includes("admin")) return "success" as const;
  return "muted" as const;
}

export default function HistoriqueScansTab({
  qrCodes,
  qrCodeFiltreId,
  onChangeQrCodeFiltre,
  onglets,
}: Props) {
  const [items, setItems] = useState<QrConsultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let annule = false;
    async function charger() {
      setLoading(true);
      setError(undefined);
      try {
        const query = qrCodeFiltreId ? `?qrCodeId=${encodeURIComponent(qrCodeFiltreId)}` : "";
        const res = await api<ApiConsultations>(`${qrCodesRoutes.consultations}${query}`);
        if (!annule) {
          setItems(Array.isArray(res) ? res : (res.data ?? []));
        }
      } catch (e) {
        if (!annule) {
          setError(e instanceof Error ? e.message : "Impossible de charger l'historique des scans.");
          setItems([]);
        }
      } finally {
        if (!annule) setLoading(false);
      }
    }

    void charger();
    return () => {
      annule = true;
    };
  }, [qrCodeFiltreId, refreshKey]);

  const codeParId = new Map(qrCodes.map((q) => [Number(q.id), q.code]));
  const q = search.trim().toLowerCase();
  const rows = items.filter((c) => {
    if (!q) return true;
    const code = c.qr_code ?? c.code ?? codeParId.get(Number(c.qr_code_id)) ?? "";
    return [
      code,
      c.profil,
      nomAgent(c),
      c.ip_address ?? c.ip,
      CIBLES_QR_CODE[c.cible_type] ?? c.cible_type,
    ].some((v) => v?.toLowerCase().includes(q));
  });

  const columns: Column<QrConsultation>[] = [
    {
      label: "Date",
      render: (c) => formatDateTime(c.date_consultation ?? c.created_at),
    },
    {
      label: "QR Code",
      render: (c) => {
        const code = c.qr_code ?? c.code ?? codeParId.get(Number(c.qr_code_id));
        return (
          <div>
            <code className="text-xs font-semibold">{code ?? `#${c.qr_code_id}`}</code>
            <p className="text-xs text-text-muted">
              {CIBLES_QR_CODE[c.cible_type] ?? c.cible_type} #{c.cible_id}
            </p>
          </div>
        );
      },
    },
    {
      label: "Profil",
      render: (c) => (
        <StatusBadge tone={tonProfil(c.profil)} label={c.profil || "Public"} />
      ),
    },
    {
      label: "Agent",
      render: (c) => nomAgent(c),
    },
    {
      label: "IP",
      render: (c) => <code>{c.ip_address ?? c.ip ?? "—"}</code>,
    },
  ];

  return (
    <DataTable
      loading={loading}
      error={error}
      rows={rows}
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-4">
          {onglets}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={qrCodeFiltreId}
              onChange={(e) => onChangeQrCodeFiltre(e.target.value)}
              aria-label="Filtrer par QR code"
              className="input-field w-auto min-w-48"
            >
              <option value="">Tous les QR codes</option>
              {qrCodes.map((qr) => (
                <option key={qr.id} value={qr.id}>
                  {qr.code} ({CIBLES_QR_CODE[qr.cible_type]})
                </option>
              ))}
            </select>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher agent, IP, profil…"
                className="input-field pl-9"
              />
            </div>
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="icon-btn border border-border"
              title="Actualiser"
              aria-label="Actualiser l'historique"
            >
              <RefreshCw className="size-4" />
            </button>
          </div>
        </div>
      }
      columns={columns}
      renderDetails={(c) => (
        <div className="grid gap-4 whitespace-normal text-sm sm:grid-cols-2">
          <div>
            <p className="card-title mb-1">Consultation</p>
            <p>
              <span className="text-text-muted">Profil : </span>
              {c.profil || "Public"}
            </p>
            <p>
              <span className="text-text-muted">Agent : </span>
              {nomAgent(c)}
            </p>
            <p>
              <span className="text-text-muted">Adresse IP : </span>
              <code>{c.ip_address ?? c.ip ?? "—"}</code>
            </p>
          </div>
          <div>
            <p className="card-title mb-1">Appareil (User-Agent)</p>
            <p className="break-all text-xs text-text-muted">{c.user_agent || "Non renseigné"}</p>
          </div>
        </div>
      )}
    />
  );
}

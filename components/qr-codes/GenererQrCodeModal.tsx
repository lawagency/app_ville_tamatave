"use client";

import { useEffect, useState } from "react";
import { QrCode } from "lucide-react";
import DatePicker from "@/components/DatePicker";
import FormModal, { FormSection } from "@/components/FormModal";
import { Field } from "@/components/ui";
import { ApiError, formatDate } from "@/lib/api";
import { peutVoir } from "@/lib/espaces";
import {
  toast,
  useAuthStore,
  useChauffeursStore,
  useProprietairesStore,
  useQrCodesStore,
  useVehiculesStore,
} from "@/stores";
import { CIBLES_QR_CODE, marqueModele, type CibleQrCode } from "@/types";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function GenererQrCodeModal({ open, onClose }: Props) {
  const user = useAuthStore((s) => s.user);
  const voitVehicules = peutVoir(user, "vehicules");
  const voitChauffeurs = peutVoir(user, "chauffeurs");
  const voitProprietaires = peutVoir(user, "proprietaires");

  const vehicules = useVehiculesStore();
  const chauffeurs = useChauffeursStore();
  const proprietaires = useProprietairesStore();
  const qrCodes = useQrCodesStore();

  const [cibleType, setCibleType] = useState<CibleQrCode>("vehicule");
  const [cibleId, setCibleId] = useState("");
  const [dateExpiration, setDateExpiration] = useState("");
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (cibleType === "vehicule" && voitVehicules) {
      void useVehiculesStore.getState().fetchAll();
    } else if (cibleType === "chauffeur" && voitChauffeurs) {
      void useChauffeursStore.getState().fetchAll();
    } else if (cibleType === "proprietaire" && voitProprietaires) {
      void useProprietairesStore.getState().fetchAll();
    }
  }, [open, cibleType, voitVehicules, voitChauffeurs, voitProprietaires]);

  function changerType(nouveauType: CibleQrCode) {
    setCibleType(nouveauType);
    setCibleId("");
  }

  function fermer() {
    setCibleType("vehicule");
    setCibleId("");
    setDateExpiration("");
    onClose();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const id = Number(cibleId);
    if (!Number.isInteger(id) || id < 1) {
      toast.error("Sélectionnez une cible valide.");
      return;
    }

    const body: {
      cible_type: CibleQrCode;
      cible_id: number;
      date_expiration?: string;
    } = {
      cible_type: cibleType,
      cible_id: id,
    };
    if (dateExpiration.trim()) {
      body.date_expiration = `${dateExpiration.trim()}T23:59:59.000Z`;
    }

    setEnregistrement(true);
    try {
      await qrCodes.create(body);
      toast.success("QR code généré avec succès");
      fermer();
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 409) {
        const donnees = err.donnees ?? {};
        const dateExp = donnees.date_expiration as string | undefined;
        const msg = dateExp
          ? `Ce véhicule possède déjà un QR code actif (expirant le ${formatDate(dateExp)}). Vous devez le révoquer pour en créer un nouveau.`
          : "Ce véhicule possède déjà un QR code actif. Vous devez le révoquer pour en créer un nouveau.";
        toast.error(msg);
      } else {
        toast.error(err.message ?? "Erreur lors de la génération du QR code.");
      }
    } finally {
      setEnregistrement(false);
    }
  }
  const peutLister =
    (cibleType === "vehicule" && voitVehicules) ||
    (cibleType === "chauffeur" && voitChauffeurs) ||
    (cibleType === "proprietaire" && voitProprietaires);

  const chargementCibles =
    (cibleType === "vehicule" && vehicules.loading && vehicules.items.length === 0) ||
    (cibleType === "chauffeur" && chauffeurs.loading && chauffeurs.items.length === 0) ||
    (cibleType === "proprietaire" && proprietaires.loading && proprietaires.items.length === 0);

  return (
    <FormModal
      size="sm"
      open={open}
      title="Générer un QR code"
      subtitle="Créez un QR code unique rattaché à un véhicule, un chauffeur ou un propriétaire."
      onClose={fermer}
      onSubmit={onSubmit}
      submitLabel="Générer"
      pending={enregistrement}
      formKey={open ? "ouvert" : "ferme"}
    >
      <FormSection title="Cible du QR code" icon={QrCode} columns={1}>
        <Field label="Type de cible *">
          <select
            name="cible_type"
            value={cibleType}
            onChange={(e) => changerType(e.target.value as CibleQrCode)}
            className="input-field"
            required
          >
            {(Object.keys(CIBLES_QR_CODE) as CibleQrCode[]).map((type) => (
              <option key={type} value={type}>
                {CIBLES_QR_CODE[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Cible *">
          {peutLister ? (
            <select
              name="cible_id"
              value={cibleId}
              onChange={(e) => setCibleId(e.target.value)}
              className="input-field"
              required
              disabled={chargementCibles}
            >
              <option value="" disabled>
                {chargementCibles
                  ? "Chargement…"
                  : `Choisir un ${CIBLES_QR_CODE[cibleType].toLowerCase()}`}
              </option>
              {cibleType === "vehicule" &&
                vehicules.items.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.immatriculation}
                    {marqueModele(v) ? ` — ${marqueModele(v)}` : ""}
                  </option>
                ))}
              {cibleType === "chauffeur" &&
                chauffeurs.items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.prenom} {c.nom.toUpperCase()} ({c.identifiant})
                  </option>
                ))}
              {cibleType === "proprietaire" &&
                proprietaires.items.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.prenom} {p.nom.toUpperCase()} ({p.identifiant})
                  </option>
                ))}
            </select>
          ) : (
            <input
              name="cible_id"
              type="number"
              min={1}
              step={1}
              required
              value={cibleId}
              onChange={(e) => setCibleId(e.target.value)}
              placeholder={`ID du ${CIBLES_QR_CODE[cibleType].toLowerCase()}`}
              className="input-field"
            />
          )}
        </Field>

        <Field label="Date d'expiration (optionnel)">
          <DatePicker
            name="date_expiration"
            defaultValue={dateExpiration}
            onChange={setDateExpiration}
            placeholder="Aucune expiration"
          />
        </Field>
      </FormSection>
    </FormModal>
  );
}

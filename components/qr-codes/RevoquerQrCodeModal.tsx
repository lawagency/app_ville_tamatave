"use client";

import { useState } from "react";
import LoadingButton from "@/components/LoadingButton";
import Modal from "@/components/Modal";
import { Field } from "@/components/ui";
import { useAction } from "@/lib/useAction";
import { revokeQrCode } from "@/stores";
import type { QrCode } from "@/types";

type Props = {
  qrCode: QrCode | null;
  onClose: () => void;
};

export default function RevoquerQrCodeModal({ qrCode, onClose }: Props) {
  const [motif, setMotif] = useState("");
  const revocation = useAction();

  function fermer() {
    setMotif("");
    onClose();
  }

  async function confirmer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!qrCode) return;
    const ok = await revocation.run(
      () => revokeQrCode(qrCode.id, motif),
      "QR code révoqué",
    );
    if (ok) fermer();
  }

  return (
    <Modal open={qrCode !== null} title="Révoquer le QR code" onClose={fermer}>
      <form onSubmit={confirmer} className="space-y-4">
        <p className="text-sm text-text-main">
          Le QR code <code className="font-semibold">{qrCode?.code}</code> sera immédiatement marqué
          comme <strong>révoqué</strong> lors des prochains contrôles.
        </p>

        <Field label="Motif de révocation (optionnel)">
          <textarea
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="Ex. : QR code perdu, endommagé ou véhicule radié…"
            className="input-field"
          />
        </Field>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={fermer}
            disabled={revocation.pending}
            className="btn-ghost"
          >
            Annuler
          </button>
          <LoadingButton
            type="submit"
            loading={revocation.pending}
            className="btn-danger-solid"
          >
            Révoquer
          </LoadingButton>
        </div>
      </form>
    </Modal>
  );
}

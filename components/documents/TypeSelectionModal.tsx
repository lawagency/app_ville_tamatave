"use client";

import Modal from "@/components/Modal";
import TypeSelector from "@/components/documents/TypeSelector";

interface TypeSelectionModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (type: "chauffeur" | "vehicule" | "proprietaire") => void;
}

export default function TypeSelectionModal({ open, onClose, onSelect }: TypeSelectionModalProps) {
  return (
    <Modal open={open} title="Sélectionner un type" onClose={onClose}>
      <p className="mb-6 text-sm text-text-muted">
        Choisissez le type d&apos;entité à laquelle le document sera rattaché
      </p>
      <TypeSelector selectedType={null} onSelect={onSelect} />
    </Modal>
  );
}

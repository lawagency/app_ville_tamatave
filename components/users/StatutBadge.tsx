import { Ban, CircleCheck, CircleMinus, CircleX, Clock, type LucideIcon } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { STATUTS_USER, type StatutUser } from "@/types";

const ICONES: Record<StatutUser, LucideIcon> = {
  en_attente: Clock,
  actif: CircleCheck,
  inactif: CircleMinus,
  rejete: CircleX,
  suspendu: Ban,
};

/** Badge du statut d'un compte : couleur + icône + libellé. */
export default function StatutBadge({ statut }: { statut: StatutUser }) {
  const info = STATUTS_USER[statut];
  if (!info) return <StatusBadge tone="muted" label={String(statut)} />;
  const Icon = ICONES[statut];

  return <span title={info.description}><StatusBadge tone={info.tone} label={info.label} icon={Icon} /></span>;
}

"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Power, Search, ShieldCheck, Trash2 } from "lucide-react";
import RegleAutorisationModal, {
  type RegleAutorisationPayload,
} from "@/components/autorisation-circulation/RegleAutorisationModal";
import TestEvaluationAutorisation from "@/components/autorisation-circulation/TestEvaluationAutorisation";
import { ConfirmDialog } from "@/components/Modal";
import {
  ActifDot,
  CellTitle,
  DataTable,
  FilterTabs,
  PageHeader,
  RowActions,
  StatusBadge,
  type Column,
} from "@/components/ui";
import { formatDateTime } from "@/lib/api";
import { peutFaire, peutVoir } from "@/lib/espaces";
import { useAction } from "@/lib/useAction";
import {
  useAuthStore,
  useParametresAutorisationCirculationStore,
  useTypesDocumentsStore,
} from "@/stores";
import {
  CIBLES_DOCUMENT,
  STATUTS_RESULTAT_AUTORISATION,
  type ParametreAutorisationCirculation,
} from "@/types";

type Filtre = "tous" | "actives" | "inactives";

const FILTRES: Record<Filtre, (r: ParametreAutorisationCirculation) => boolean> = {
  tous: () => true,
  actives: (r) => r.actif,
  inactives: (r) => !r.actif,
};

function libellesConditions(regle: ParametreAutorisationCirculation): string[] {
  const docs = regle.conditions?.documents_expires;
  if (Array.isArray(docs) && docs.length > 0) {
    return docs.map(
      (c) => `${c.type_document} expiré (${CIBLES_DOCUMENT[c.cible] ?? c.cible})`,
    );
  }
  const cles = Object.keys(regle.conditions ?? {});
  return cles.length > 0 ? ["Condition avancée"] : ["Aucune condition"];
}

export default function AutorisationCirculationPage() {
  const user = useAuthStore((s) => s.user);
  const peutCreer = peutFaire(user, "parametres_autorisation_circulation", "creer");
  const peutModifier = peutFaire(user, "parametres_autorisation_circulation", "modifier");
  const peutSupprimer = peutFaire(user, "parametres_autorisation_circulation", "supprimer");
  const voitTypesDocuments = peutVoir(user, "types_documents");

  const regles = useParametresAutorisationCirculationStore();
  const typesDocuments = useTypesDocumentsStore((s) => s.items);

  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ParametreAutorisationCirculation | null>(null);
  const [deleting, setDeleting] = useState<ParametreAutorisationCirculation | null>(null);

  const enregistrement = useAction();
  const action = useAction();

  useEffect(() => {
    useParametresAutorisationCirculationStore.getState().fetchAll();
  }, []);

  useEffect(() => {
    if (voitTypesDocuments) useTypesDocumentsStore.getState().fetchAll();
  }, [voitTypesDocuments]);

  const reglesTriees = [...regles.items].sort(
    (a, b) => a.priorite - b.priorite || a.id - b.id,
  );

  const q = search.trim().toLowerCase();
  const trouvees = reglesTriees.filter((r) => {
    if (!q) return true;
    const resultatLabel = STATUTS_RESULTAT_AUTORISATION[r.statut_resultat]?.label ?? "";
    const conditionsTexte = libellesConditions(r).join(" ");
    return [r.nom, r.description, resultatLabel, conditionsTexte, String(r.priorite)].some((v) =>
      v?.toLowerCase().includes(q),
    );
  });

  const rows = trouvees.filter(FILTRES[filtre]);
  const compte = (f: Filtre) => trouvees.filter(FILTRES[f]).length;
  const prochainePriorite = regles.items.reduce((max, r) => Math.max(max, r.priorite), 0) + 1;

  function ouvrir(regle: ParametreAutorisationCirculation | null) {
    setEditing(regle);
    setFormOpen(true);
  }

  function fermer() {
    setFormOpen(false);
    setDeleting(null);
  }

  async function onSave(payload: RegleAutorisationPayload) {
    const ok = await enregistrement.run(
      () => (editing ? regles.update(editing.id, payload) : regles.create(payload)),
      editing ? `Règle « ${payload.nom} » modifiée` : `Règle « ${payload.nom} » créée`,
    );
    if (ok) fermer();
  }

  function basculer(r: ParametreAutorisationCirculation) {
    return action.run(
      () => regles.update(r.id, { actif: !r.actif }),
      `Règle « ${r.nom} » ${r.actif ? "désactivée" : "activée"}`,
    );
  }

  async function onDelete() {
    if (!deleting) return;
    const ok = await action.run(
      () => regles.remove(deleting.id),
      `Règle « ${deleting.nom} » supprimée`,
    );
    if (ok) fermer();
  }

  const columns: Column<ParametreAutorisationCirculation>[] = [
    {
      label: "Priorité",
      render: (r) => <span className="badge badge-primary">Priorité {r.priorite}</span>,
    },
    {
      label: "Règle",
      render: (r) => (
        <CellTitle
          title={r.nom}
          subtitle={r.description ?? undefined}
          icon={<ShieldCheck className="size-5" />}
        />
      ),
    },
    {
      label: "Condition",
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          {libellesConditions(r).map((libelle) => (
            <span
              key={libelle}
              className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary"
            >
              {libelle}
            </span>
          ))}
        </div>
      ),
    },
    {
      label: "Résultat",
      render: (r) => {
        const info = STATUTS_RESULTAT_AUTORISATION[r.statut_resultat];
        return (
          <StatusBadge
            tone={info?.tone ?? "muted"}
            label={info?.label ?? r.statut_resultat}
          />
        );
      },
    },
    {
      label: "Statut",
      render: (r) => <ActifDot actif={r.actif} />,
    },
    ...(peutModifier || peutSupprimer
      ? [
          {
            label: "Actions",
            align: "right" as const,
            render: (r: ParametreAutorisationCirculation) => (
              <RowActions
                actions={[
                  {
                    label: "Modifier",
                    icon: Pencil,
                    visible: peutModifier,
                    onClick: () => ouvrir(r),
                  },
                  {
                    label: r.actif ? "Désactiver" : "Activer",
                    icon: Power,
                    variant: r.actif ? undefined : ("success" as const),
                    visible: peutModifier,
                    onClick: () => basculer(r),
                  },
                  {
                    label: "Supprimer",
                    icon: Trash2,
                    variant: "danger" as const,
                    visible: peutSupprimer,
                    onClick: () => setDeleting(r),
                  },
                ]}
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title="Autorisation de circulation"
        subtitle="Règles métier évaluées par priorité croissante (1 = priorité maximale)"
        action={
          peutCreer && (
            <button onClick={() => ouvrir(null)} className="btn-primary flex items-center gap-2">
              <Plus className="size-4" />
              Nouvelle règle
            </button>
          )
        }
      />

      <DataTable
        loading={regles.loading}
        error={regles.error}
        rows={rows}
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-4">
            <FilterTabs
              value={filtre}
              onChange={setFiltre}
              tabs={[
                { key: "tous", label: "Toutes", count: compte("tous"), tone: "primary" },
                { key: "actives", label: "Actives", count: compte("actives"), tone: "success" },
                { key: "inactives", label: "Inactives", count: compte("inactives"), tone: "muted" },
              ]}
            />
            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une règle, un document, un résultat…"
                className="input-field pl-9"
              />
            </div>
          </div>
        }
        columns={columns}
        renderDetails={(r) => (
          <div className="grid gap-4 whitespace-normal text-sm sm:grid-cols-3">
            <div>
              <p className="card-title mb-1">Description</p>
              <p className="text-text-main">{r.description || "Aucune description."}</p>
            </div>
            <div>
              <p className="card-title mb-1">Conditions évaluées</p>
              <ul className="space-y-1 text-text-main">
                {libellesConditions(r).map((libelle) => (
                  <li key={libelle}>• {libelle}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1 text-text-muted">
              <p className="card-title mb-1">Informations</p>
              <p>Ordre d&apos;évaluation : Priorité {r.priorite}</p>
              <p>Créée le {formatDateTime(r.created_at)}</p>
              <p>Modifiée le {formatDateTime(r.updated_at)}</p>
            </div>
          </div>
        )}
      />

      <TestEvaluationAutorisation />

      <RegleAutorisationModal
        open={formOpen}
        regle={editing}
        typesDocuments={typesDocuments}
        prochainePriorite={prochainePriorite}
        pending={enregistrement.pending}
        onClose={fermer}
        onSave={onSave}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer la règle"
        message={
          <>
            Supprimer la règle <strong>{deleting?.nom}</strong> ? Elle ne sera plus prise en compte
            lors de l&apos;évaluation des autorisations de circulation.
          </>
        }
        onConfirm={onDelete}
        onClose={fermer}
      />
    </>
  );
}

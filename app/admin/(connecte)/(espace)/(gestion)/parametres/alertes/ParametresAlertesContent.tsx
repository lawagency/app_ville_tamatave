"use client";

import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, X, ChevronDown, ChevronUp } from "lucide-react";
import { DataTable, PageHeader, Field } from "@/components/ui";
import LoadingButton from "@/components/LoadingButton";
import Skeleton from "@/components/Skeleton";
import type { ParametreAlerte, ParametreAlerteInput, TypeDocumentOption } from "@/types";
import { CANAUX_ALERTE } from "@/types";
import { useParametresAlertesStore } from "@/stores/parametresAlertesStore";
import { useTypesDocumentsStore } from "@/stores/typesDocumentsStore";
import { useAction } from "@/lib/useAction";

export function ParametresAlertesContent() {
  const parametres = useParametresAlertesStore();
  const typesDocuments = useTypesDocumentsStore();
  const [loading, setLoading] = useState(true);
  const [modalOuverte, setModalOuverte] = useState(false);
  const [parametreEdition, setParametreEdition] = useState<ParametreAlerte | null>(null);
  const [formData, setFormData] = useState<ParametreAlerteInput>({
    type_document_id: null,
    jours_avant: 30,
    canal: "dashboard",
    actif: true,
  });
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof ParametreAlerteInput, string>>>({});

  const action = useAction();

  useEffect(() => {
    parametres.fetchAll();
    typesDocuments.fetchAll();
    setLoading(false);
  }, []);

  // Options pour le select Type de document (avec "Tous les documents")
  const typeDocumentOptions: TypeDocumentOption[] = [
    { id: null, nom: "Tous les documents", duree_valeur: null, duree_unite: null, cibles: [], actif: true, created_at: "" } as TypeDocumentOption,
    ...typesDocuments.items.map((t) => ({ ...t, nom: t.nom })),
  ];

  function ouvrirModalCreation() {
    setParametreEdition(null);
    setFormData({ type_document_id: null, jours_avant: 30, canal: "dashboard", actif: true });
    setFormErrors({});
    setModalOuverte(true);
  }

  function ouvrirModalEdition(p: ParametreAlerte) {
    setParametreEdition(p);
    setFormData({
      type_document_id: p.type_document_id,
      jours_avant: p.jours_avant,
      canal: p.canal,
      actif: p.actif,
    });
    setFormErrors({});
    setModalOuverte(true);
  }

  function fermerModal() {
    setModalOuverte(false);
    setParametreEdition(null);
    setFormErrors({});
  }

  function validerFormulaire(): boolean {
    const errors: Partial<Record<keyof ParametreAlerteInput, string>> = {};
    if (formData.jours_avant < 0) errors.jours_avant = "Le nombre de jours doit être positif";
    if (formData.jours_avant > 365) errors.jours_avant = "Maximum 365 jours";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validerFormulaire()) return;

    const body: ParametreAlerteInput = { ...formData };

    const ok = await action.run(
      async () => {
        if (parametreEdition) {
          await parametres.update(parametreEdition.id, body);
        } else {
          await parametres.create(body);
        }
      },
      parametreEdition ? "Règle modifiée" : "Règle créée",
    );

    if (ok) {
      fermerModal();
    }
  }

  async function handleSupprimer(id: number) {
    if (!confirm("Supprimer cette règle d'alerte ?")) return;
    await action.run(
      async () => parametres.remove(id),
      "Règle supprimée",
    );
  }

  const canauxOptions = Object.entries(CANAUX_ALERTE).map(([value, label]) => ({ value: value as keyof typeof CANAUX_ALERTE, label }));

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Paramètres des alertes" subtitle="Configurez les règles de notification avant expiration des documents" />
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="card">
              <Skeleton className="h-5 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Paramètres des alertes"
        subtitle="Configurez les règles de notification avant expiration des documents"
        action={
          <LoadingButton onClick={ouvrirModalCreation} loading={action.pending} className="btn-primary">
            <Plus className="size-4 mr-2" />
            Ajouter une règle
          </LoadingButton>
        }
      />

      {parametres.error && <p className="alert-error">{parametres.error}</p>}

      {parametres.items.length === 0 ? (
        <div className="card text-center py-12">
          <svg className="mx-auto size-12 text-text-muted mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <h3 className="text-lg font-semibold text-text-main mb-2">Aucune règle configurée</h3>
          <p className="text-text-muted mb-4">Créez votre première règle pour être notifié avant l'expiration des documents.</p>
          <LoadingButton onClick={ouvrirModalCreation} className="btn-primary">
            <Plus className="size-4 mr-2" />
            Ajouter une règle
          </LoadingButton>
        </div>
      ) : (
        <DataTable
          rows={parametres.items}
          columns={[
            {
              label: "Type de document",
              render: (p) => p.type_document_nom ?? "Tous les documents",
            },
            {
              label: "Jours avant",
              render: (p) => `${p.jours_avant} jour${p.jours_avant > 1 ? "s" : ""}`,
              align: "right",
            },
            {
              label: "Canal",
              render: (p) => (
                <span className="badge badge-primary">{CANAUX_ALERTE[p.canal]}</span>
              ),
            },
            {
              label: "Statut",
              render: (p) => (
                <span className={`badge ${p.actif ? "badge-success" : "badge-muted"}`}>
                  {p.actif ? "Actif" : "Inactif"}
                </span>
              ),
            },
            {
              label: "Actions",
              align: "right",
              render: (p) => (
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => ouvrirModalEdition(p)}
                    className="icon-btn p-1.5"
                    title="Modifier"
                  >
                    <Edit className="size-4" />
                  </button>
                  <button
                    onClick={() => handleSupprimer(p.id)}
                    className="icon-btn p-1.5 text-danger hover:bg-danger/10"
                    title="Supprimer"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {/* Modale Création/Modification */}
      {modalOuverte && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={fermerModal}>
          <div className="w-full max-w-md bg-surface rounded-lg shadow-xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">
                {parametreEdition ? "Modifier la règle" : "Nouvelle règle d'alerte"}
              </h2>
              <button onClick={fermerModal} className="icon-btn">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="Type de document *">
                <select
                  value={formData.type_document_id ?? ""}
                  onChange={(e) => setFormData({ ...formData, type_document_id: e.target.value ? Number(e.target.value) : null })}
                  className="input-field"
                  required
                >
                  {typeDocumentOptions.map((opt) => (
                    <option key={opt.id ?? "all"} value={opt.id ?? ""}>
                      {opt.nom}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Jours avant expiration *">
                <input
                  type="number"
                  min="0"
                  max="365"
                  value={formData.jours_avant}
                  onChange={(e) => setFormData({ ...formData, jours_avant: Number(e.target.value) || 0 })}
                  className="input-field"
                  required
                  aria-invalid={!!formErrors.jours_avant}
                  aria-describedby={formErrors.jours_avant ? "jours-avant-error" : undefined}
                />
                {formErrors.jours_avant && (
                  <p id="jours-avant-error" className="text-danger text-xs mt-1" role="alert">{formErrors.jours_avant}</p>
                )}
              </Field>

              <Field label="Canal de notification *">
                <select
                  value={formData.canal}
                  onChange={(e) => setFormData({ ...formData, canal: e.target.value as keyof typeof CANAUX_ALERTE })}
                  className="input-field"
                  required
                >
                  {canauxOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Statut">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.actif}
                    onChange={(e) => setFormData({ ...formData, actif: e.target.checked })}
                    className="size-4 accent-primary border-border rounded"
                  />
                  <span className="text-sm">Actif</span>
                </label>
              </Field>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button type="button" onClick={fermerModal} className="btn-ghost" disabled={action.pending}>
                  Annuler
                </button>
                <LoadingButton type="submit" loading={action.pending} className="btn-primary">
                  {parametreEdition ? "Modifier" : "Créer"}
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
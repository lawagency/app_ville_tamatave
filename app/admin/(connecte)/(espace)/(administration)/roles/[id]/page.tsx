"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Home, IdCard, Lock, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CellTitle,
  DetailPanel,
  PageHeader,
  Progress,
  StatusDot,
} from "@/components/ui";
import { countPermissions, peutVoir } from "@/lib/espaces";
import {
  ESPACE_CHAUFFEUR,
  ESPACE_PROPRIETAIRE,
  ESPACE_TERRAIN,
  ESPACES_PERMISSIONS,
  espacesDesPermissions,
} from "@/lib/espaces";
import { TOTAL_PERMISSIONS, TOTAL_PERMISSIONS_PROPRIETAIRE, type Permissions, type Role } from "@/types";
import { useAuthStore, useRolesStore, useUsersStore } from "@/stores";
import PermissionsSummary from "@/components/roles/PermissionsSummary";

const SUPER_ADMIN = "super_admin";
const PROPRIETAIRE = "proprietaire";

export default function RoleDetailPage() {
  const params = useParams();
  const id = Number(params.id);
  const roles = useRolesStore();
  const users = useUsersStore((s) => s.items);
  const voitUsers = peutVoir(useAuthStore((s) => s.user), "users");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;
    async function charger() {
      setLoading(true);
      setError(null);
      try {
        const role = roles.items.find((r) => Number(r.id) === id);
        if (!role && !roles.loading) {
          setError("Rôle introuvable");
          return;
        }
        if (voitUsers) {
          await useUsersStore.getState().fetchAll();
        }
        if (annule) return;
        // Role will be in store after fetchAll
      } catch (e) {
        if (!annule) setError(e instanceof Error ? e.message : "Erreur de chargement");
      } finally {
        if (!annule) setLoading(false);
      }
    }
    void charger();
    return () => {
      annule = true;
    };
  }, [id, roles.loading, voitUsers]);

  const role = roles.items.find((r) => Number(r.id) === id);

  if (!role && !loading) return <div className="alert-error">Rôle introuvable</div>;
  if (!role) return <div className="flex items-center justify-center min-h-[400px]">Chargement…</div>;

  const isSuperAdmin = role.code === SUPER_ADMIN;
  const isProprietaire = role.code === PROPRIETAIRE;

  const totalPerms = isProprietaire ? TOTAL_PERMISSIONS_PROPRIETAIRE : TOTAL_PERMISSIONS;
  const permCount = countPermissions(role.permissions);

  const espaces =
    isSuperAdmin ? ESPACES_PERMISSIONS : espacesDesPermissions(role.permissions);

  const userCount = voitUsers
    ? users.filter((u) => String(u.role_id) === String(role.id)).length
    : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Détails du rôle"
        subtitle={role.nom}
        action={
          <Link href="/admin/roles" className="btn-ghost flex items-center gap-2">
            <ArrowLeft className="size-4" />
            Retour à la liste
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-4">
        <DetailPanel
          title="Informations"
          icon={IdCard}
          items={[
            { label: "Code", value: <code>{role.code}</code> },
            { label: "Nom", value: role.nom },
            { label: "Description", value: role.description ?? "—" },
            {
              label: "Utilisateurs",
              value:
                userCount !== undefined
                  ? `${userCount} compte${userCount > 1 ? "s" : ""}`
                  : "—",
            },
            {
              label: "Protection",
              value: role.est_systeme
                ? "Rôle système, non supprimable"
                : "Rôle personnalisé, modifiable",
            },
            { label: "Statut", value: <ActifDot actif={role.actif} /> },
          ]}
        />

        <div className="lg:col-span-3 space-y-6">
          <DetailPanel
            title="Espace(s) d'accès"
            icon={isSuperAdmin ? ShieldCheck : Home}
            items={[
              {
                label: "Type",
                value: role.est_systeme
                  ? <StatusDot tone="primary" label="Système" />
                  : <StatusDot tone="muted" label="Personnalisé" />,
              },
              {
                label: "Espace(s)",
                value:
                  isSuperAdmin ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                      <ShieldCheck className="size-3.5" />
                      Accès à tous les espaces
                    </span>
                  ) : isProprietaire ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-accent/20 px-2 py-1 text-xs font-semibold text-text-main">
                      <Home className="size-3.5" />
                      Espace propriétaire
                    </span>
                  ) : espaces.length === 0 ? (
                    <span className="text-text-muted">Aucun</span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {espaces.map((e) => (
                        <span
                          key={e.id}
                          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${e.couleur.douce}`}
                        >
                          <e.icon className="size-3.5" />
                          {e.titre}
                        </span>
                      ))}
                    </div>
                  ),
              },
              {
                label: "Permissions totales",
                value: isSuperAdmin ? (
                  <Progress value={1} max={1} tone="success" label="Total" />
                ) : (
                  <Progress
                    value={permCount}
                    max={totalPerms}
                    label={`${permCount}/${totalPerms}`}
                  />
                ),
              },
            ]}
          />

          <DetailPanel
            title="Permissions accordées"
            icon={ShieldCheck}
            items={[
              {
                label: "Détails",
                value:
                  isSuperAdmin ? (
                    <p className="alert-info">Super administrateur : accès à tous les modules.</p>
                  ) : isProprietaire ? (
                    <PermissionsSummary
                      permissions={role.permissions}
                      espaces={[ESPACE_PROPRIETAIRE]}
                    />
                  ) : (
                    <PermissionsSummary
                      permissions={role.permissions}
                      espaces={[
                        ESPACES_PERMISSIONS.find((e) => e.id === "administration")!,
                        ESPACES_PERMISSIONS.find((e) => e.id === "gestion")!,
                        ESPACE_PROPRIETAIRE,
                        ESPACE_CHAUFFEUR,
                        ESPACE_TERRAIN,
                      ].filter(Boolean)}
                    />
                  ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

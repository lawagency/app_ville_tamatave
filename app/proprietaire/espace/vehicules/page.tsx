"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleX, Eye, Info, Pencil, Plus, Siren, Tag, UserCog } from "lucide-react";
import { RowActions } from "@/components/ui";
import ListeMesVehicules from "@/components/vehicules/ListeMesVehicules";
import VehiculeFormModal from "@/components/vehicules/VehiculeFormModal";
import { AttribuerChauffeurModal } from "@/components/vehicules/VehiculeModals";
import MiseEnVenteModal from "@/components/ventes-vehicules/MiseEnVenteModal";
import { ConfirmDialog } from "@/components/Modal";
import { peutVoir } from "@/lib/espaces";
import { api } from "@/lib/api";
import { chargerVentes, statutVente, ventesActivesParVehicule } from "@/lib/ventesVehicules";
import { vehiculesRoutes, ventesVehiculesRoutes } from "@/lib/apiRoutes";
import type { Vehicule, VenteVehicule } from "@/types";
import { useAuthStore, useMesVehiculesStore } from "@/stores";
import { useAction } from "@/lib/useAction";

type Modale =
  { type: "formulaire"; vehicule: Vehicule | null } | { type: "chauffeur"; vehicule: Vehicule };

/** Véhicules du propriétaire : il les ajoute, les décrit et les confie à ses chauffeurs. */
export default function MesVehiculesPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const vehicules = useMesVehiculesStore();
  const droits = user?.permissions?.mes_vehicules;
  const voit = peutVoir(user, "mes_vehicules");
  const [modale, setModale] = useState<Modale | null>(null);
  const [vehiculeAMettreEnVente, setVehiculeAMettreEnVente] = useState<Vehicule | null>(null);
  const [venteAAnnuler, setVenteAAnnuler] = useState<VenteVehicule | null>(null);
  const [vehiculeAVoler, setVehiculeAVoler] = useState<Vehicule | null>(null);
  const [ventes, setVentes] = useState<VenteVehicule[]>([]);
  const [venteStatuts, setVenteStatuts] = useState<Record<number, "en_vente" | "en_attente">>({});
  const [ventesError, setVentesError] = useState<string>();
  const annulation = useAction();
  const signalementVol = useAction();
  const peutVoirVentes = peutVoir(user, "mes_ventes");
  const peutVendre = user?.role === "super_admin" || user?.permissions?.mes_ventes?.creer === true;
  const peutModifierVente =
    user?.role === "super_admin" || user?.permissions?.mes_ventes?.modifier === true;

  useEffect(() => {
    if (voit) useMesVehiculesStore.getState().fetchAll();
  }, [voit]);

  const chargerMesVentes = useCallback(async () => {
    if (!peutVoirVentes) return;
    setVentesError(undefined);
    try {
      const ventesChargees = await chargerVentes(ventesVehiculesRoutes.mesVentes);
      setVentes(ventesChargees);
      setVenteStatuts(ventesActivesParVehicule(ventesChargees));
    } catch (e) {
      setVentesError(e instanceof Error ? e.message : "Impossible de charger vos ventes.");
      throw e;
    }
  }, [peutVoirVentes]);

  useEffect(() => {
    void Promise.resolve()
      .then(chargerMesVentes)
      .catch(() => undefined);
  }, [chargerMesVentes]);

  async function annulerVente() {
    if (!venteAAnnuler) return;
    const ok = await annulation.run(async () => {
      await api(ventesVehiculesRoutes.annuler(venteAAnnuler.id), "POST");
      await Promise.all([
        chargerMesVentes(),
        useMesVehiculesStore.getState().fetchAll({ force: true }),
      ]);
    }, "Vente annulée");
    if (ok) setVenteAAnnuler(null);
  }

  async function signalerVol() {
    if (!vehiculeAVoler) return;
    const ok = await signalementVol.run(async () => {
      await api(vehiculesRoutes.signalerVol(vehiculeAVoler.id), "PATCH");
      await useMesVehiculesStore.getState().fetchAll({ force: true });
    }, "Véhicule signalé comme volé");
    if (ok) setVehiculeAVoler(null);
  }

  const ficheDe = (v: Vehicule) => `/proprietaire/espace/vehicules/${v.id}`;
  const venteActiveDe = (v: Vehicule) =>
    ventes.find(
      (vente) =>
        vente.vehicule_id === v.id &&
        ["en_vente", "en_attente"].includes(statutVente(vente) ?? ""),
    );
  const boutonAjouter = droits?.creer && (
    <button
      onClick={() => setModale({ type: "formulaire", vehicule: null })}
      className="btn-primary flex w-full items-center justify-center gap-2 lg:w-auto"
    >
      <Plus className="size-4 shrink-0" />
      Ajouter un véhicule
    </button>
  );

  if (!voit) {
    return (
      <p className="alert-info">
        La gestion de vos véhicules n&apos;est pas ouverte pour votre compte. Contactez la mairie.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-primary">Mes véhicules</h1>
          <p className="mt-1 text-text-muted">
            Les véhicules enregistrés à votre nom et leur chauffeur.
          </p>
        </div>
        {boutonAjouter}
      </div>

      <ListeMesVehicules
        loading={vehicules.loading}
        error={vehicules.error}
        rows={vehicules.items}
        lien={ficheDe}
        lienChauffeur={(id) => `/proprietaire/espace/chauffeurs/${id}`}
        ventesActives={venteStatuts}
        boutonAjouter={boutonAjouter}
        menu={(v) => (
          <RowActions
            actions={[
              { label: "Voir la fiche", icon: Eye, onClick: () => router.push(ficheDe(v)) },
              {
                label: "Modifier",
                icon: Pencil,
                visible: droits?.modifier === true,
                onClick: () => setModale({ type: "formulaire", vehicule: v }),
              },
              {
                label: v.chauffeur_actuel_id
                  ? "Changer de chauffeur"
                  : "Attribuer un chauffeur",
                icon: UserCog,
                visible: droits?.modifier === true,
                onClick: () => setModale({ type: "chauffeur", vehicule: v }),
              },
              {
                label: "Signaler comme volé",
                icon: Siren,
                variant: "danger",
                visible: !v.est_vole,
                onClick: () => setVehiculeAVoler(v),
              },
            ]}
          />
        )}
        vente={(v) => {
          const venteActive = venteActiveDe(v);
          if (peutVendre && !venteActive && !v.est_a_vendre && !v.est_vendu) {
            return (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setVehiculeAMettreEnVente(v);
                }}
                className="btn-ghost inline-flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap lg:min-h-0 lg:w-auto"
              >
                <Tag className="size-4 shrink-0" />
                Mettre en vente
              </button>
            );
          }
          if (peutModifierVente && venteActive) {
            return (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setVenteAAnnuler(venteActive);
                }}
                className="btn-danger inline-flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap lg:min-h-0 lg:w-auto"
              >
                <CircleX className="size-4 shrink-0" />
                Annuler la vente
              </button>
            );
          }
          return null;
        }}
      />

      {ventesError && <p className="alert-error">{ventesError}</p>}
      <p className="flex items-start gap-2 text-xs text-text-muted sm:text-sm">
        <Info className="mt-0.5 size-4 shrink-0" />
        Un véhicule ajouté apparaît « En vérification » jusqu&apos;à ce que la mairie le valide. Le
        statut et l&apos;autorisation de circuler sont décidés par la mairie.
      </p>

      {modale?.type === "formulaire" && (
        <VehiculeFormModal
          key={modale.vehicule?.id ?? "nouveau"}
          espace="proprietaire"
          vehicule={modale.vehicule}
          onClose={() => setModale(null)}
        />
      )}
      {modale?.type === "chauffeur" && (
        <AttribuerChauffeurModal
          vehicule={modale.vehicule}
          espace="proprietaire"
          onClose={() => setModale(null)}
        />
      )}
      {vehiculeAMettreEnVente && (
        <MiseEnVenteModal
          vehicule={vehiculeAMettreEnVente}
          onClose={() => setVehiculeAMettreEnVente(null)}
          onSaved={async () => {
            await Promise.all([
              chargerMesVentes(),
              useMesVehiculesStore.getState().fetchAll({ force: true }),
            ]);
          }}
        />
      )}
      <ConfirmDialog
        open={venteAAnnuler !== null}
        title="Annuler la vente"
        message="Le véhicule ne sera plus proposé à la vente."
        confirmLabel="Annuler la vente"
        onConfirm={annulerVente}
        onClose={() => setVenteAAnnuler(null)}
      />
      <ConfirmDialog
        open={vehiculeAVoler !== null}
        title="Signaler comme volé"
        message={
          <>
            Signaler <strong>{vehiculeAVoler?.immatriculation}</strong> comme volé ? Cette action
            alertera les contrôles sur le terrain.
          </>
        }
        confirmLabel="Signaler le vol"
        onConfirm={signalerVol}
        onClose={() => setVehiculeAVoler(null)}
      />
    </div>
  );
}

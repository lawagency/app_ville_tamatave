import { createCrudStore } from "./createCrudStore";
import { vehiculesRoutes } from "@/lib/apiRoutes";
import type { Vehicule } from "@/types";

export const useVehiculesStore = createCrudStore<Vehicule>(vehiculesRoutes.list);

/** Véhicules du propriétaire connecté (espace propriétaire). */
export const useMesVehiculesStore = createCrudStore<Vehicule>(vehiculesRoutes.mesVehicules);

import { createCrudStore } from "./createCrudStore";
import { chauffeursRoutes } from "@/lib/apiRoutes";
import type { Chauffeur } from "@/types";

export const useChauffeursStore = createCrudStore<Chauffeur>(chauffeursRoutes.list);

/** Chauffeurs du propriétaire connecté (espace propriétaire). */
export const useMesChauffeursStore = createCrudStore<Chauffeur>(chauffeursRoutes.mesChauffeurs);

import { createCrudStore } from "./createCrudStore";
import { communesRoutes } from "@/lib/apiRoutes";
import type { Commune } from "@/types";

export const useCommunesStore = createCrudStore<Commune>(communesRoutes.list);

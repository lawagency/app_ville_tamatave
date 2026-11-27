import { createCrudStore } from "./createCrudStore";
import { parametresAlertesRoutes } from "@/lib/apiRoutes";
import type { ParametreAlerte } from "@/types";

export const useParametresAlertesStore = createCrudStore<ParametreAlerte>(
  parametresAlertesRoutes.list,
);
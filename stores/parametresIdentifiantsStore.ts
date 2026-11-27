import { createCrudStore } from "./createCrudStore";
import { parametresIndentifiantsRoutes } from "@/lib/apiRoutes";
import type { ParametreIdentifiant } from "@/types";

export const useParametresIdentifiantsStore = createCrudStore<ParametreIdentifiant>(
  parametresIndentifiantsRoutes.list,
);

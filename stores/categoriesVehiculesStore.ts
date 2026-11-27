import { createCrudStore } from "./createCrudStore";
import { categoriesVehiculesRoutes } from "@/lib/apiRoutes";
import type { CategorieVehicule } from "@/types";

export const useCategoriesVehiculesStore =
  createCrudStore<CategorieVehicule>(categoriesVehiculesRoutes.list);

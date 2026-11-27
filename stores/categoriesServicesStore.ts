import { createCrudStore } from "./createCrudStore";
import { categoriesServicesRoutes } from "@/lib/apiRoutes";
import type { CategorieService } from "@/types";

export const useCategoriesServicesStore = createCrudStore<CategorieService>(categoriesServicesRoutes.list);

import { createCrudStore } from "./createCrudStore";
import { typesVehiculesRoutes } from "@/lib/apiRoutes";
import type { TypeVehicule } from "@/types";

export const useTypesVehiculesStore = createCrudStore<TypeVehicule>(typesVehiculesRoutes.list);

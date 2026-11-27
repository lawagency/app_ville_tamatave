import { createCrudStore } from "./createCrudStore";
import { typesChauffeursRoutes } from "@/lib/apiRoutes";
import type { TypeChauffeur } from "@/types";

export const useTypesChauffeursStore = createCrudStore<TypeChauffeur>(typesChauffeursRoutes.list);

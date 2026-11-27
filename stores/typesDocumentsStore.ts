import { createCrudStore } from "./createCrudStore";
import { typesDocumentsRoutes } from "@/lib/apiRoutes";
import type { TypeDocument } from "@/types";

export const useTypesDocumentsStore = createCrudStore<TypeDocument>(typesDocumentsRoutes.list);

import { createCrudStore } from "./createCrudStore";
import { typesDocumentsSousTypesRoutes } from "@/lib/apiRoutes";
import type { SousTypeDocument } from "@/types";

export const useSousTypesDocumentsStore = createCrudStore<SousTypeDocument>(
  typesDocumentsSousTypesRoutes.list,
);

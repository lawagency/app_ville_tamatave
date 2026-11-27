import { createCrudStore } from "./createCrudStore";
import { documentsRoutes } from "@/lib/apiRoutes";
import type { Document } from "@/types";

export const useDocumentsStore = createCrudStore<Document>(documentsRoutes.list);
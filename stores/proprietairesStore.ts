import { createCrudStore } from "./createCrudStore";
import { proprietairesRoutes } from "@/lib/apiRoutes";
import type { Proprietaire } from "@/types";

export const useProprietairesStore = createCrudStore<Proprietaire>(proprietairesRoutes.list);

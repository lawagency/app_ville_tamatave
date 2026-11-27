import { createCrudStore } from "./createCrudStore";
import { controlesRoutes } from "@/lib/apiRoutes";
import type { Controle } from "@/types";

export const useControlesStore = createCrudStore<Controle>(controlesRoutes.list);

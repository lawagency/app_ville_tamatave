import { createCrudStore } from "./createCrudStore";
import { parametresAutorisationCirculationRoutes } from "@/lib/apiRoutes";
import type { ParametreAutorisationCirculation } from "@/types";

export const useParametresAutorisationCirculationStore =
  createCrudStore<ParametreAutorisationCirculation>(parametresAutorisationCirculationRoutes.list);

import { createCrudStore } from "./createCrudStore";
import { unitesControleRoutes } from "@/lib/apiRoutes";
import type { UniteControle } from "@/types";

export const useUnitesControleStore = createCrudStore<UniteControle>(unitesControleRoutes.list);

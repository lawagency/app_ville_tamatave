import { motifsAnomaliesRoutes } from "@/lib/apiRoutes";
import type { MotifAnomalie } from "@/types";
import { createCrudStore } from "./createCrudStore";

export const useMotifsAnomaliesStore = createCrudStore<MotifAnomalie>(motifsAnomaliesRoutes.list);

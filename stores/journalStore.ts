import { createCrudStore } from "./createCrudStore";
import { journalActivitesRoutes } from "@/lib/apiRoutes";
import type { JournalActivite } from "@/types";

/** Journal en lecture seule : seul `fetchAll` est utilisé. */
export const useJournalStore = createCrudStore<JournalActivite>(journalActivitesRoutes.list);

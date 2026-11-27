import { createCrudStore } from "./createCrudStore";
import { rolesRoutes } from "@/lib/apiRoutes";
import type { Role } from "@/types";

export const useRolesStore = createCrudStore<Role>(rolesRoutes.list);

import { createCrudStore } from "./createCrudStore";
import { usersRoutes } from "@/lib/apiRoutes";
import type { User } from "@/types";

export const useUsersStore = createCrudStore<User>(usersRoutes.list);

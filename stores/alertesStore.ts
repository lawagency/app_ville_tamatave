import { create } from "zustand";
import { api } from "@/lib/api";
import { alertesRoutes } from "@/lib/apiRoutes";
import { dataLoader } from "@/lib/dataLoader";
import type { Alerte } from "@/types";

type AlertesState = {
  items: Alerte[];
  loading: boolean;
  error?: string;
  fetchAll: () => Promise<void>;
  markAsRead: (id: number | string) => Promise<void>;
  traiter: (id: number | string, action: "traiter" | "ignorer") => Promise<void>;
};

export const useAlertesStore = create<AlertesState>()((set, get) => ({
  items: [],
  loading: true,
  error: undefined,

  fetchAll: async () => {
    set({ loading: true, error: undefined });
    try {
      const data = await dataLoader.get<Alerte[]>(alertesRoutes.list);
      set({ items: data || [], loading: false });
    } catch (e) {
      set({
        error: (e as Error).message || "Impossible de charger les alertes",
        loading: false,
        items: []
      });
    }
  },

  markAsRead: async (id) => {
    const data = await api<Alerte>(alertesRoutes.lire(id), "PATCH");
    const items = get().items.map((a) => (a.id === id ? data : a));
    set({ items });
  },

  traiter: async (id, action) => {
    await api(alertesRoutes.traiter(id), "PATCH", {
      statut: action === "ignorer" ? "ignoree" : "traitee",
    });
    await get().fetchAll();
  },
}));
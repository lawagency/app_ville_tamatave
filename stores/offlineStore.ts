import { create } from "zustand";
import { getQueuedControles, syncQueuedControles } from "@/lib/offlineControl";
import { toast } from "./toastStore";

type OfflineState = {
  online: boolean;
  pendingCount: number;
  syncing: boolean;
  setOnline: (online: boolean) => void;
  refreshPending: () => Promise<void>;
  syncNow: () => Promise<void>;
};

export const useOfflineStore = create<OfflineState>()((set, get) => ({
  online: true,
  pendingCount: 0,
  syncing: false,

  setOnline: (online) => set({ online }),

  refreshPending: async () => {
    const queue = await getQueuedControles();
    set({ pendingCount: queue.length });
  },

  syncNow: async () => {
    if (get().syncing || !get().online) return;
    const queue = await getQueuedControles();
    if (queue.length === 0) {
      set({ pendingCount: 0 });
      return;
    }
    set({ syncing: true });
    try {
      const { synced, failed } = await syncQueuedControles();
      await get().refreshPending();
      if (synced > 0) {
        toast.success(`${synced} contrôle${synced > 1 ? "s" : ""} synchronisé${synced > 1 ? "s" : ""}`);
      }
      if (failed > 0) {
        toast.error(`${failed} contrôle${failed > 1 ? "s" : ""} n'ont pas pu être synchronisés`);
      }
    } catch (e) {
      toast.error((e as Error).message || "Échec de la synchronisation des contrôles");
    } finally {
      set({ syncing: false });
    }
  },
}));

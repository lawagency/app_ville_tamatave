import { create } from "zustand";
import { api } from "@/lib/api";
import { persist } from "zustand/middleware";
import { authRoutes } from "@/lib/apiRoutes";
import { dataLoader } from "@/lib/dataLoader";
import type { AgentLoginResponse, LoginResponse, SessionUser, UniteSession } from "@/types";

type AuthState = {
  token: string | null;
  user: SessionUser | null;
  unite: UniteSession | null;
  /** Passe à `true` une fois la session relue depuis localStorage. */
  hydrated: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginAgent: (code_acces: string) => Promise<void>;
  /** Relit l'utilisateur et les permissions actuelles de son rôle (modifiables par la mairie). */
  rafraichir: () => Promise<void>;
  logout: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      unite: null,
      hydrated: false,

      login: async (email, password) => {
        const res = await api<LoginResponse>(authRoutes.login, "POST", {
          email,
          password,
        });
        set({ token: res.access_token, user: res.user, unite: null });
      },

      loginAgent: async (code_acces) => {
        const res = await api<AgentLoginResponse>(authRoutes.agent, "POST", {
          code_acces,
        });
        set({ token: res.access_token, user: res.user, unite: res.unite });
      },

      rafraichir: async () => {
        if (!get().token || get().unite) return;
        try {
          const user = await api<SessionUser>(authRoutes.moi);
          set({ user: { ...get().user, ...user } });
        } catch {
          // Hors ligne ou API indisponible : on garde la session telle quelle
        }
      },

      logout: () => {
        dataLoader.clear();
        set({ token: null, user: null, unite: null });
      },
    }),
    {
      name: "auth",
      partialize: ({ token, user, unite }) => ({ token, user, unite }),
      // Relue manuellement côté client pour éviter un écart d'hydratation avec le rendu serveur
      skipHydration: true,
      onRehydrateStorage: () => () => useAuthStore.setState({ hydrated: true }),
    },
  ),
);

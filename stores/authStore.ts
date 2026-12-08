import { create } from "zustand";
import { api } from "@/lib/api";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { authRoutes } from "@/lib/apiRoutes";
import { clearCacheMotifs } from "@/lib/useMotifsAnomalies";
import { dataLoader } from "@/lib/dataLoader";
import type { AgentLoginResponse, LoginResponse, SessionUser, UniteSession } from "@/types";

const memoryStorage = new Map<string, string>();

/**
 * Stockage résilient : utilise localStorage, puis sessionStorage ou la mémoire
 * si le navigateur mobile bloque le stockage persistant (mode privé, WebView…).
 */
const safeStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      const value = window.localStorage.getItem(name);
      if (value !== null) return value;
    } catch {
      // localStorage bloqué
    }
    try {
      const value = window.sessionStorage.getItem(name);
      if (value !== null) return value;
    } catch {
      // sessionStorage bloqué
    }
    return memoryStorage.get(name) ?? null;
  },
  setItem: (name, value) => {
    memoryStorage.set(name, value);
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(name, value);
      return;
    } catch {
      // localStorage bloqué ou plein : repli sur sessionStorage
    }
    try {
      window.sessionStorage.setItem(name, value);
    } catch {
      // Conservation en mémoire uniquement
    }
  },
  removeItem: (name) => {
    memoryStorage.delete(name);
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignoré
    }
    try {
      window.sessionStorage.removeItem(name);
    } catch {
      // ignoré
    }
  },
};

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
        clearCacheMotifs();
        set({ token: null, user: null, unite: null });
      },
    }),
    {
      name: "auth",
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ token, user, unite }) => ({ token, user, unite }),
      // Relue manuellement côté client pour éviter un écart d'hydratation avec le rendu serveur
      skipHydration: true,
      onRehydrateStorage: () => () => useAuthStore.setState({ hydrated: true }),
    },
  ),
);

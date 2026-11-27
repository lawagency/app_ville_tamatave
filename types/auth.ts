import type { Permissions } from "./role";

export type UniteSession = {
  id: number;
  nom: string;
  type?: string;
  code_acces: string;
  commune_id?: number | null;
};

export type SessionUser = {
  nom: string;
  prenom: string;
  role: string;
  /** Permissions du rôle, renvoyées par `/auth/login` ou `/auth/agent` puis relues par `/auth/moi`. */
  permissions?: Permissions;
};

export type LoginResponse = {
  access_token: string;
  user: SessionUser;
};

export type AgentLoginResponse = {
  access_token: string;
  unite: UniteSession;
  user: SessionUser;
};

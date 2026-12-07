import { NextRequest } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
import { authRoutes } from "@/lib/apiRoutes";

export type SessionUser = {
  nom: string;
  prenom: string;
  role: string;
  permissions?: Record<string, string[]>;
};

export type Session = {
  user: SessionUser;
  access_token: string;
};

/**
 * Extrait le token Bearer de l'en-tête Authorization.
 */
function getTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  return authHeader.slice(7);
}

/**
 * Vérifie le token auprès de l'API backend et retourne la session utilisateur.
 */
async function verifyTokenWithAPI(token: string): Promise<SessionUser | null> {
  try {
    const res = await fetch(`${API_URL}${authRoutes.moi}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      // Ne pas mettre en cache pour avoir les permissions à jour
      cache: "no-store",
    });

    if (!res.ok) return null;

    const user = await res.json();
    return user as SessionUser;
  } catch {
    return null;
  }
}

/**
 * Fonction d'authentification pour les API Routes Next.js.
 * Lit le token Bearer depuis l'en-tête Authorization,
 * le vérifie auprès de l'API backend, et retourne la session.
 *
 * @returns La session utilisateur si authentifié, null sinon.
 */
export async function auth(request: NextRequest): Promise<Session | null> {
  const token = getTokenFromRequest(request);
  if (!token) return null;

  const user = await verifyTokenWithAPI(token);
  if (!user) return null;

  return { user, access_token: token };
}

/**
 * Version simplifiée qui ne retourne que l'utilisateur (pour compatibilité).
 */
export async function getSession(request: NextRequest): Promise<SessionUser | null> {
  const session = await auth(request);
  return session?.user ?? null;
}

/**
 * Middleware helper : vérifie l'auth et retourne une réponse 401 si non autorisé.
 * Utile pour protéger une route API d'un seul coup.
 */
export async function requireAuth(request: NextRequest): Promise<Session> {
  const session = await auth(request);
  if (!session) {
    throw new Response(
      JSON.stringify({ success: false, message: "Non autorisé" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }
  return session;
}
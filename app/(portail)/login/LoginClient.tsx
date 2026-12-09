"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, KeyRound, LogIn, ShieldCheck } from "lucide-react";
import LoadingButton from "@/components/LoadingButton";
import PasswordInput from "@/components/PasswordInput";
import Skeleton from "@/components/Skeleton";
import { Field, FilterTabs } from "@/components/ui";
import TrafficIllustration from "@/components/login/TrafficIllustration";
import { ApiError } from "@/lib/api";
import { toast, useAuthStore, useCompteNonActifStore, type ContactMairie } from "@/stores";
import type { StatutUser } from "@/types";

type ModeConnexion = "particulier" | "agent";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");
  const modeInitial: ModeConnexion =
    searchParams.get("mode") === "agent" ? "agent" : "particulier";

  const [mode, setMode] = useState<ModeConnexion>(modeInitial);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const login = useAuthStore((s) => s.login);
  const loginAgent = useAuthStore((s) => s.loginAgent);

  function destinationApresConnexion(defaut: string) {
    return nextUrl && nextUrl.startsWith("/") ? nextUrl : defaut;
  }

  async function submitParticulier(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(undefined);
    setLoading(true);
    try {
      await login(String(form.get("email") ?? "").trim(), String(form.get("password") ?? ""));
      const role = useAuthStore.getState().user?.role;
      if (role === "proprietaire") {
        toast.success("Connexion réussie");
        router.replace(destinationApresConnexion("/proprietaire/espace"));
        return;
      }
      if (role === "chauffeur") {
        toast.success("Connexion réussie");
        router.replace(destinationApresConnexion("/chauffeur/espace"));
        return;
      }
      if (role === "agent_police" || role === "agent_controle_municipal") {
        toast.success("Connexion réussie");
        router.replace(destinationApresConnexion("/agent/profil"));
        return;
      }
      if (role === "super_admin" || role === "administrateur_general") {
        toast.success("Connexion réussie");
        router.replace(destinationApresConnexion("/admin/dashboard"));
        return;
      }
      if (role) {
        toast.success("Connexion réussie");
        router.replace(destinationApresConnexion("/admin/espaces"));
        return;
      }

      useAuthStore.getState().logout();
      throw new Error("Le rôle associé à ce compte est introuvable.");
    } catch (err) {
      if (err instanceof ApiError && err.donnees?.code === "COMPTE_NON_ACTIF") {
        useCompteNonActifStore.getState().definir({
          statut: err.donnees.statut as StatutUser,
          mairie: (err.donnees.mairie as ContactMairie | null) ?? null,
        });
        router.push("/proprietaire/compte-non-actif");
        return;
      }
      setError((err as Error).message);
      setLoading(false);
    }
  }

  async function submitAgent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const codeAcces = String(form.get("code_acces") ?? "").trim().toUpperCase();
    if (!codeAcces) {
      setError("Saisissez le code d'accès de votre unité.");
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      await loginAgent(codeAcces);
      const unite = useAuthStore.getState().unite;
      toast.success(unite ? `Connecté : ${unite.nom}` : "Session agent activée");
      router.replace(destinationApresConnexion("/"));
    } catch (err) {
      if (err instanceof ApiError) {
        const rawMessage = err.donnees?.message;
        const apiMessage = Array.isArray(rawMessage)
          ? rawMessage.join(", ")
          : typeof rawMessage === "string" && rawMessage.trim()
            ? rawMessage
            : undefined;
        const fallbackParStatut: Record<number, string> = {
          400: "Champ invalide.",
          401: "Code d'accès invalide ou inactif.",
          403: "Code d'accès expiré.",
        };
        setError(apiMessage ?? fallbackParStatut[err.status] ?? err.message);
      } else {
        setError((err as Error).message);
      }
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-4 lg:max-w-6xl lg:px-8 lg:py-10">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-stretch lg:gap-16">
        <section className="flex flex-col justify-center">
          <Link
            href="/"
            className="mb-6 hidden w-fit items-center gap-2 text-sm font-semibold text-primary hover:underline lg:inline-flex"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Retour à l’accueil
          </Link>
          <div className="p-4 sm:p-8">
        <span className="flex size-12 items-center justify-center rounded-md bg-primary/10 text-primary">
          {mode === "agent" ? <ShieldCheck className="size-6" /> : <LogIn className="size-6" />}
        </span>
        <h1 className="page-title mt-4 text-center">Connexion au portail</h1>
        <p className="mt-1 text-center text-sm text-text-muted">
          Accédez à votre espace sécurisé.
        </p>

        <div className="mt-5">
          <FilterTabs
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(undefined);
            }}
            className="flex-col items-stretch lg:grid lg:grid-cols-2 [&>button]:w-full [&>button]:justify-center lg:[&>button]:whitespace-nowrap"
            tabs={[
              { key: "particulier", label: "E-mail et mot de passe", tone: "primary" },
              { key: "agent", label: "Agent de contrôle", tone: "primary" },
            ]}
          />
        </div>

        {error && <p className="alert-error mt-5">{error}</p>}

        {mode === "particulier" ? (
          <form onSubmit={submitParticulier} className="mt-6 space-y-4">
            <Field label="Email">
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="nom@exemple.mg"
                className="input-field"
              />
            </Field>
            <Field label="Mot de passe">
              <PasswordInput
                name="password"
                required
                autoComplete="current-password"
                className="input-field"
              />
            </Field>
            <LoadingButton type="submit" loading={loading} className="btn-primary w-full">
              Se connecter
            </LoadingButton>
          </form>
        ) : (
          <form onSubmit={submitAgent} className="mt-6 space-y-4">
            <Field label="Code d'accès">
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
                <input
                  name="code_acces"
                  type="text"
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="Ex. PM-TAM-01"
                  className="input-field pl-9 uppercase"
                />
              </div>
            </Field>
            <p className="text-xs text-text-muted">
              Code fourni à votre unité de contrôle (police municipale, gendarmerie…) pour
              effectuer les contrôles sur le terrain.
            </p>
            <LoadingButton type="submit" loading={loading} className="btn-primary w-full">
              Se connecter
            </LoadingButton>
          </form>
        )}

        <div className="mt-6 space-y-2 text-center text-xs text-text-muted">
          <p>
            Propriétaire : créez votre compte{" "}
            <Link href="/proprietaire/inscription" className="font-semibold text-primary hover:underline">
              ici
            </Link>.
          </p>
          <p>Chauffeur : demandez votre accès à la mairie.</p>
        </div>

          </div>
        </section>

        <aside
          aria-labelledby="login-aside-title"
          className="hidden flex-col items-center justify-center bg-background px-8 py-12 lg:flex"
        >
          <TrafficIllustration />
          <h2 id="login-aside-title" className="mt-6 text-center text-lg font-semibold text-primary">
            Circulation sûre et contrôlée
          </h2>
          <p className="mt-1 max-w-xs text-center text-sm text-text-muted">
            Propriétaires, véhicules, chauffeurs et contrôles réunis sur une seule plateforme.
            </p>
        </aside>
      </div>
    </div>
  );
}

export default function LoginClient() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-4 lg:items-center lg:py-10">
          <div className="card mobile-flat space-y-4 p-4 sm:p-8">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
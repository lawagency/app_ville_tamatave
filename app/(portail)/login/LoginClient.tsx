"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, LogIn, ShieldCheck, UserRound } from "lucide-react";
import LoadingButton from "@/components/LoadingButton";
import PasswordInput from "@/components/PasswordInput";
import Skeleton from "@/components/Skeleton";
import { Field, FilterTabs } from "@/components/ui";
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
      useAuthStore.getState().logout();
      throw new Error(
        "Cet espace est réservé aux propriétaires et chauffeurs. Les agents municipaux utilisent /admin.",
      );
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
    const codeAcces = String(form.get("code_acces") ?? "").trim();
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
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
      <div className="card w-full p-6 sm:p-8">
        <span className="flex size-12 items-center justify-center rounded-md bg-primary/10 text-primary">
          {mode === "agent" ? <ShieldCheck className="size-6" /> : <LogIn className="size-6" />}
        </span>
        <h1 className="page-title mt-4">Connexion au portail</h1>
        <p className="mt-1 text-sm text-text-muted">
          Choisissez votre profil pour accéder au portail public.
        </p>

        <div className="mt-5">
          <FilterTabs
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(undefined);
            }}
            tabs={[
              { key: "particulier", label: "Propriétaire / Chauffeur", tone: "primary" },
              { key: "agent", label: "Agent de contrôle", tone: "success" },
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
            <p className="pt-2 text-center text-xs text-text-muted">
              Nouveau propriétaire ?{" "}
              <Link href="/proprietaire/inscription" className="font-semibold text-primary hover:underline">
                Créer un compte
              </Link>
            </p>
          </form>
        ) : (
          <form onSubmit={submitAgent} className="mt-6 space-y-4">
            <Field label="Code d'accès de l'unité *">
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
                <input
                  name="code_acces"
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="Ex. ABC123"
                  className="input-field pl-9 uppercase"
                />
              </div>
            </Field>
            <p className="text-xs text-text-muted">
              Code fourni à votre unité de contrôle (police municipale, gendarmerie…) pour
              effectuer les contrôles sur le terrain.
            </p>
            <LoadingButton type="submit" loading={loading} className="btn-secondary w-full">
              Activer la session agent
            </LoadingButton>
          </form>
        )}

        <div className="mt-6 border-t border-border pt-4 text-center text-xs text-text-muted">
          <UserRound className="mr-1 inline size-3.5" />
          Administration municipale ?{" "}
          <Link href="/admin" className="font-semibold text-primary hover:underline">
            Accès /admin
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginClient() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
          <div className="card w-full space-y-4 p-8">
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
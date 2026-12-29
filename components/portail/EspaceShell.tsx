"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Menu, Search, X, type LucideIcon } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { Avatar } from "@/components/ui";
import { fichierUrl } from "@/lib/api";
import { peutVoir } from "@/lib/espaces";
import NotificationsPanel from "@/components/layout/NotificationsPanel";
import { activerSonAlertes } from "@/stores/toastStore";
import { useAlertesStore, useAuthStore, useUiStore } from "@/stores";
import type { Portail } from "./portails";

export type LienEspace = {
  href: string;
  label: string;
  icon: LucideIcon;
  bientot?: boolean;
  /** Module accordé au rôle (page Rôles) ; absent : toujours visible. */
  module?: string;
};

type Props = {
  portail: Portail;
  liens: LienEspace[];
  /** Fiche de l'utilisateur connecté, chargée par l'espace (nom, identifiant et photo). */
  fiche: {
    identifiant: string;
    photo_chemin: string | null;
    nom: string;
    prenom: string;
  } | null;
  /** Charge la fiche une fois l'accès vérifié. */
  charger: () => void;
  /** Vide la fiche à la déconnexion. */
  vider: () => void;
  /** Barre latérale foncée avec avatar centré, nom et séparateur (espace propriétaire). */
  sidebarProfil?: boolean;
  /** Barre du haut avec pilule de recherche filtrant le menu (espace propriétaire). */
  rechercheMenu?: boolean;
  children: React.ReactNode;
};

/** Minuscules sans accents pour comparer les libellés du menu. */
function normaliser(texte: string) {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Initiales pour l'avatar quand aucune photo n'est renseignée. */
function initiales(texte: string) {
  return texte
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot[0]?.toUpperCase() ?? "")
    .join("");
}

/** Menu latéral d'un espace : logo, liens autorisés, déconnexion. */
function Sidebar({
  portail,
  liens,
  onLogout,
  onNavigate,
  profil,
  recherche = "",
}: {
  portail: Portail;
  liens: LienEspace[];
  onLogout: () => void;
  /** Clic sur un lien : referme le menu mobile. */
  onNavigate: () => void;
  /** Renseigné : variante avec grand avatar et nom en haut de la barre latérale. */
  profil?: { nom: string; photo: string | null } | null;
  /** Texte saisi dans la barre de recherche pour filtrer les entrées. */
  recherche?: string;
}) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const accueil = `${portail.base}/espace`;
  const visibles = liens.filter((l) => !l.module || peutVoir(user, l.module));
  const estActif = (href: string) =>
    // Le tableau de bord est la racine : seulement lui-même ; les autres incluent leurs fiches
    href === accueil ? pathname === href : pathname.startsWith(href);

  if (profil) {
    const filtre = normaliser(recherche);
    const affiches = filtre
      ? visibles.filter((l) => normaliser(l.label).includes(filtre))
      : visibles;

    return (
      <div className="flex h-full min-h-0 flex-col bg-primary-hover text-white dark:bg-surface">
        <div className="flex shrink-0 flex-col items-center pb-4 pt-6 lg:px-6 lg:pt-10">
          <div className="aspect-square size-20 shrink-0 overflow-hidden rounded-full border border-border bg-background lg:size-28">
            {profil.photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- image servie par l'API
              <img
                src={profil.photo}
                alt={profil.nom}
                className="size-full object-cover object-center"
              />
            ) : (
              <span className="flex size-full items-center justify-center text-2xl font-bold text-primary lg:text-4xl">
                {initiales(profil.nom)}
              </span>
            )}
          </div>
          <p className="mt-3 w-full truncate px-6 text-center text-base font-semibold text-white lg:mt-5">
            {profil.nom}
          </p>
          <div className="mt-3 h-px w-1/2 bg-white/20 lg:mt-4" />
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2 pt-3 lg:pb-0 lg:pt-0">
          <div className="flex flex-col gap-1 lg:min-h-full lg:justify-evenly">
            {affiches.length === 0 && (
              <p className="py-3 pl-6 pr-4 text-sm text-white/60 lg:py-4 lg:pl-8 lg:pr-5">
                Aucun résultat
              </p>
            )}
            {affiches.map(({ href, label, icon: Icon, bientot }) =>
              bientot ? (
                <span
                  key={href}
                  className="flex w-full cursor-not-allowed items-center gap-3 py-3 pl-6 pr-4 text-sm font-medium text-white/50 lg:py-4 lg:pl-8 lg:pr-5"
                  title="Bientôt disponible"
                >
                  <Icon className="size-5 shrink-0" strokeWidth={1.8} />
                  <span className="flex-1 whitespace-nowrap">{label}</span>
                  <span className="shrink-0 rounded-sm bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                    Bientôt
                  </span>
                </span>
              ) : (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  className={`flex w-full items-center gap-3 py-3 pl-6 pr-4 text-sm font-medium transition-colors lg:py-4 lg:pl-8 lg:pr-5 ${
                    estActif(href)
                      ? "bg-accent text-on-accent"
                      : "text-white/80 hover:bg-primary/40 hover:text-white"
                  }`}
                >
                  <Icon className="size-5 shrink-0" strokeWidth={1.8} />
                  {label}
                </Link>
              ),
            )}
          </div>
        </nav>

        <div className="shrink-0 border-t border-white/20 p-2 lg:px-0 lg:pb-4 lg:pt-2">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-danger transition-colors hover:bg-danger/5 active:bg-danger/5 lg:pl-8 lg:pr-5"
          >
            <LogOut className="size-5 shrink-0" strokeWidth={1.8} />
            Déconnexion
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Link
        href={portail.base}
        onClick={onNavigate}
        // Même hauteur que la barre du haut (h-16)
        className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-5"
      >
        <span className="flex size-9 items-center justify-center rounded-md bg-primary font-extrabold text-accent">
          VT
        </span>
        <span className="leading-tight">
          <span className="block text-lg font-extrabold tracking-wide text-primary">TOAMASINA</span>
          <span className="block text-xs font-semibold text-secondary">{portail.libelle}</span>
        </span>
      </Link>

      <nav className="flex-1 px-3 py-3">
        {visibles.map(({ href, label, icon: Icon, bientot }) => (
          <div key={href} className="nav-item">
            {bientot ? (
              <span
                className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-3 py-2.5 text-text-muted/60"
                title="Bientôt disponible"
              >
                <Icon className="size-5 shrink-0" strokeWidth={1.8} />
                <span className="flex-1 whitespace-nowrap">{label}</span>
                <span className="shrink-0 rounded-sm bg-background px-1 py-0.5 text-[10px] font-semibold uppercase">
                  Bientôt
                </span>
              </span>
            ) : (
              <Link
                href={href}
                onClick={onNavigate}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 font-medium transition-colors ${
                  estActif(href)
                    ? "bg-primary text-white"
                    : "text-text-muted hover:bg-background hover:text-primary"
                }`}
              >
                <Icon className="size-5 shrink-0" strokeWidth={1.8} />
                {label}
              </Link>
            )}
          </div>
        ))}
      </nav>

      <div className="p-4">
        <button
          onClick={onLogout}
          className="btn-primary flex w-full items-center justify-center gap-2 py-3"
        >
          <LogOut className="size-4" />
          Déconnexion
        </button>
      </div>
    </div>
  );
}

/**
 * Cadre d'un espace connecté (propriétaire, chauffeur) : accès réservé au rôle du portail,
 * menu latéral, barre du haut, fiche chargée une fois et permissions relues.
 */
export default function EspaceShell({
  portail,
  liens,
  fiche,
  charger,
  vider,
  sidebarProfil = false,
  rechercheMenu = false,
  children,
}: Props) {
  const router = useRouter();
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const autorise = user?.role === portail.role;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [recherche, setRecherche] = useState("");
  const setNotificationsOpen = useUiStore((s) => s.setNotificationsOpen);
  const nonLues = useAlertesStore(
    (s) => s.items.filter((alerte) => alerte.statut === "nouvelle" && !alerte.lu).length,
  );
  const voitAlertes = peutVoir(user, "mes_alertes");

  useEffect(() => {
    if (hydrated && !autorise) router.replace("/login");
  }, [hydrated, autorise, router]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const precedent = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = precedent;
    };
  }, [sidebarOpen]);

  useEffect(() => {
    if (!autorise) return;
    charger();
    // Les droits du rôle (page Rôles) peuvent avoir changé depuis la connexion
    useAuthStore.getState().rafraichir();
  }, [autorise, charger]);

  useEffect(() => {
    if (!autorise || !voitAlertes) return;
    const actualiser = () => {
      if (document.visibilityState === "visible") {
        void useAlertesStore.getState().fetchAll();
      }
    };
    const activerAudioAuGeste = () => {
      activerSonAlertes();
      document.removeEventListener("pointerdown", activerAudioAuGeste);
      document.removeEventListener("keydown", activerAudioAuGeste);
    };
    const actualiserAuRetour = () => actualiser();
    void Promise.resolve().then(() => actualiser());
    const intervalle = window.setInterval(() => actualiser(), 30_000);
    document.addEventListener("visibilitychange", actualiserAuRetour);
    window.addEventListener("focus", actualiserAuRetour);
    document.addEventListener("pointerdown", activerAudioAuGeste);
    document.addEventListener("keydown", activerAudioAuGeste);
    return () => {
      window.clearInterval(intervalle);
      document.removeEventListener("visibilitychange", actualiserAuRetour);
      window.removeEventListener("focus", actualiserAuRetour);
      document.removeEventListener("pointerdown", activerAudioAuGeste);
      document.removeEventListener("keydown", activerAudioAuGeste);
    };
  }, [autorise, voitAlertes]);

  if (!hydrated || !autorise) return null;

  const nom = fiche
    ? `${fiche.prenom} ${fiche.nom.toUpperCase()}`
    : `${user.prenom} ${user.nom}`;

  function logout() {
    useAuthStore.getState().logout();
    vider();
    router.replace(portail.base);
  }

  function ouvrirPremiereCorrespondance() {
    const filtre = normaliser(recherche);
    if (!filtre) return;
    const premiere = liens
      .filter((l) => !l.module || peutVoir(user, l.module))
      .find((l) => normaliser(l.label).includes(filtre));
    if (premiere && !premiere.bientot) router.push(premiere.href);
  }

  const sidebar = (
    <Sidebar
      portail={portail}
      liens={liens}
      onLogout={logout}
      onNavigate={() => setSidebarOpen(false)}
      profil={
        sidebarProfil ? { nom, photo: fichierUrl(fiche?.photo_chemin) } : null
      }
      recherche={recherche}
    />
  );

  const cloche = voitAlertes ? (
    <button
      onClick={() => {
        activerSonAlertes();
        setNotificationsOpen(true);
        void useAlertesStore.getState().fetchAll();
      }}
      className="icon-btn relative shrink-0"
      aria-label="Notifications"
    >
      <Bell className="size-5" />
      {nonLues > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-sm bg-danger px-1 text-[10px] font-bold text-white">
          {nonLues}
        </span>
      )}
    </button>
  ) : null;

  return (
    <div className="relative flex min-h-screen flex-1">
      {/* Sidebar desktop */}
      <aside
        className={`sticky top-0 hidden h-screen w-60 shrink-0 flex-col lg:flex ${
          sidebarProfil ? "bg-primary-hover dark:bg-surface" : "border-r border-border bg-surface"
        }`}
      >
        {sidebar}
      </aside>

      {/* Surcouche mobile : fond sombre + sidebar en drawer */}
      {sidebarOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col shadow-xl lg:hidden ${
              sidebarProfil ? "bg-primary-hover dark:bg-surface" : "border-r border-border bg-surface"
            }`}
          >
            {/* Le logo est déjà dans la sidebar : seul le bouton de fermeture est ajouté */}
            <button
              onClick={() => setSidebarOpen(false)}
              className={`icon-btn absolute right-3 top-3 z-10 ${
                sidebarProfil ? "text-white hover:bg-primary hover:text-white" : ""
              }`}
              aria-label="Fermer le menu"
            >
              <X className="size-5" />
            </button>
            {sidebar}
          </aside>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {rechercheMenu ? (
          <header className="flex items-center gap-3 px-6 pt-6 lg:px-10">
            <button
              onClick={() => setSidebarOpen((o) => !o)}
              className="icon-btn shrink-0 lg:hidden"
              aria-label="Menu"
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-4">
              <Search className="size-4 shrink-0 text-text-muted" />
              <input
                type="search"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    ouvrirPremiereCorrespondance();
                  }
                }}
                placeholder="Rechercher"
                aria-label="Rechercher dans le menu"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-text-main outline-none placeholder:text-text-muted"
              />
            </div>
            {cloche}
            <ThemeToggle className="icon-btn shrink-0" />
          </header>
        ) : (
          <header className="flex h-16 items-center gap-4 border-b border-border bg-surface px-6 lg:px-10">
            <button
              onClick={() => setSidebarOpen((o) => !o)}
              className="icon-btn lg:hidden"
              aria-label="Menu"
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <div className="lg:hidden">
              <span className="flex size-10 items-center justify-center rounded-md bg-primary font-extrabold text-accent">
                VT
              </span>
            </div>
            {cloche}
            <ThemeToggle className="icon-btn ml-auto" />
            <Link
              href={`${portail.base}/espace/profil`}
              className="flex items-center gap-3 rounded-md px-2 py-1 transition-colors hover:bg-surface"
            >
              <span className="hidden text-right leading-tight sm:block">
                <span className="block text-sm font-semibold">{nom}</span>
                <span className="block text-xs capitalize text-text-muted">
                  {fiche?.identifiant ?? portail.qui}
                </span>
              </span>
              <Avatar label={nom} photo={fichierUrl(fiche?.photo_chemin)} />
            </Link>
            <button onClick={logout} className="icon-btn lg:hidden" aria-label="Déconnexion">
              <LogOut className="size-5" />
            </button>
          </header>
        )}
        <main className="min-w-0 flex-1 px-6 py-6 lg:px-10">{children}</main>
      </div>
      <NotificationsPanel />
    </div>
  );
}

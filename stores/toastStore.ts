import { create } from "zustand";

export type ToastType = "success" | "error" | "info";

export type Toast = {
  id: number;
  type: ToastType;
  message: string;
  href?: string;
};

const DUREE_MS = 4000;

type ToastState = {
  toasts: Toast[];
  push: (type: ToastType, message: string, href?: string) => void;
  dismiss: (id: number) => void;
};

let prochainId = 1;
let contexteAudio: AudioContext | undefined;

function audioDisponible() {
  if (typeof window === "undefined" || !window.AudioContext) return null;
  contexteAudio ??= new window.AudioContext();
  return contexteAudio;
}

export function activerSonAlertes() {
  const contexte = audioDisponible();
  if (contexte?.state === "suspended") {
    void contexte.resume().catch(() => undefined);
  }
}

function jouerSonAlerte() {
  const contexte = audioDisponible();
  if (!contexte || contexte.state !== "running") return;

  [880, 660].forEach((frequence, index) => {
    const debut = contexte.currentTime + index * 0.12;
    const oscillateur = contexte.createOscillator();
    const volume = contexte.createGain();
    oscillateur.frequency.value = frequence;
    volume.gain.setValueAtTime(0.0001, debut);
    volume.gain.exponentialRampToValueAtTime(0.12, debut + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, debut + 0.13);
    oscillateur.connect(volume);
    volume.connect(contexte.destination);
    oscillateur.start(debut);
    oscillateur.stop(debut + 0.14);
  });
}

export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],

  push: (type, message, href) => {
    const id = prochainId++;
    set({ toasts: [...get().toasts, { id, type, message, href }] });
    setTimeout(() => get().dismiss(id), DUREE_MS);
  },

  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

/** Raccourcis utilisables partout, y compris hors composant. */
export const toast = {
  success: (message: string) => useToastStore.getState().push("success", message),
  error: (message: string) => useToastStore.getState().push("error", message),
  info: (message: string) => useToastStore.getState().push("info", message),
  alerte: (message: string, href: string) => {
    activerSonAlertes();
    jouerSonAlerte();
    useToastStore.getState().push("info", message, href);
  },
};

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, QrCode } from "lucide-react";
import Modal from "@/components/Modal";
import { Field } from "@/components/ui";

type Props = {
  open: boolean;
  onClose: () => void;
};

type BarcodeDetectorLike = {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
};

function extraireCode(valeur: string): string {
  const brut = valeur.trim();
  if (!brut) return "";
  const match = brut.match(/\/scan\/([^/?#]+)/i);
  if (match?.[1]) return decodeURIComponent(match[1]);
  return brut;
}

export default function QrScannerModal({ open, onClose }: Props) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [manuel, setManuel] = useState("");
  const [erreurCamera, setErreurCamera] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    if (!open) return;
    let annule = false;
    let stream: MediaStream | null = null;
    let timer: number | undefined;

    function arreterCamera() {
      if (timer) window.clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      setCameraActive(false);
    }

    async function demarrer() {
      setErreurCamera(null);
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setErreurCamera("Caméra indisponible sur ce navigateur. Saisissez le code ci-dessous.");
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (annule) {
          arreterCamera();
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setCameraActive(true);
        }

        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;

        if (!DetectorCtor) {
          setErreurCamera(
            "Détection automatique non prise en charge sur ce navigateur. Utilisez l'appareil photo natif ou saisissez le code.",
          );
          return;
        }

        const detector = new DetectorCtor({ formats: ["qr_code"] });
        timer = window.setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const brut = codes[0]?.rawValue;
            const code = brut ? extraireCode(brut) : "";
            if (code) {
              arreterCamera();
              onClose();
              router.push(`/scan/${encodeURIComponent(code)}`);
            }
          } catch {
            // Frame ignorée
          }
        }, 300);
      } catch {
        if (!annule) {
          setErreurCamera(
            "Accès à la caméra refusé ou indisponible. Saisissez le code manuellement ci-dessous.",
          );
        }
      }
    }

    void demarrer();
    return () => {
      annule = true;
      arreterCamera();
    };
  }, [open, onClose, router]);

  function soumettreManuel(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = extraireCode(manuel);
    if (!code) return;
    setManuel("");
    onClose();
    router.push(`/scan/${encodeURIComponent(code)}`);
  }

  return (
    <Modal open={open} title="Scanner un QR Code" onClose={onClose} centered>
      <div className="space-y-5">
        <div className="overflow-hidden rounded-md border border-border bg-background">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`aspect-video w-full object-cover ${cameraActive ? "block" : "hidden"}`}
          />
          {!cameraActive && (
            <div className="flex aspect-video flex-col items-center justify-center gap-2 p-6 text-center text-text-muted">
              <Camera className="size-8 text-primary" />
              <p className="text-sm">Initialisation de la caméra…</p>
            </div>
          )}
        </div>

        {erreurCamera && <p className="alert-info">{erreurCamera}</p>}

        <form onSubmit={soumettreManuel} className="space-y-3 border-t border-border pt-4">
          <Field label="Ou saisir / coller le code QR">
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <QrCode className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
                <input
                  value={manuel}
                  onChange={(e) => setManuel(e.target.value)}
                  placeholder="Ex. 550e8400-e29b-41d4…"
                  className="input-field pl-9"
                />
              </div>
              <button type="submit" className="btn-primary shrink-0">
                Vérifier
              </button>
            </div>
          </Field>
        </form>
      </div>
    </Modal>
  );
}

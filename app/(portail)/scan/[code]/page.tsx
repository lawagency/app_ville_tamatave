import type { Metadata } from "next";
import { Suspense } from "react";
import ScanClient from "./ScanClient";
import Skeleton from "@/components/Skeleton";

export const metadata: Metadata = {
  title: "Scan QR Code - Portail des Transports Urbains",
  description: "Vérifiez un véhicule ou un chauffeur par scan de QR code",
};

export default function ScanQrCodePage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-lg px-6 py-4 sm:py-6">
          <div className="card space-y-4">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      }
    >
      <ScanClient params={params} />
    </Suspense>
  );
}
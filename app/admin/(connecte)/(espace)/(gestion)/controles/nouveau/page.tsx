import { Suspense } from "react";
import NouveauControleClient from "@/components/controles/NouveauControleClient";
import Skeleton from "@/components/Skeleton";

export default function NouveauControlePage() {
  return (
    <Suspense
      fallback={
        <div className="card space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-40 w-full" />
        </div>
      }
    >
      <NouveauControleClient />
    </Suspense>
  );
}

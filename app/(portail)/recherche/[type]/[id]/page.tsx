import { Suspense } from "react";
import Skeleton from "@/components/Skeleton";
import RechercheDetailClient from "./RechercheDetailClient";

export default function RechercheDetailPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-lg px-0 py-0 sm:px-6 sm:py-6">
          <div className="space-y-4 p-5">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      }
    >
      <RechercheDetailClient params={params} />
    </Suspense>
  );
}

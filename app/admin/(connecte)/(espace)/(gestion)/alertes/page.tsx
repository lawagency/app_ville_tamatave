import { Suspense } from "react";
import { AlertesContent } from "./AlertesContent";

export default function AlertesPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
      <AlertesContent />
    </Suspense>
  );
}
import { Suspense } from "react";
import { ParametresAlertesContent } from "./ParametresAlertesContent";

export default function ParametresAlertesPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
      <ParametresAlertesContent />
    </Suspense>
  );
}
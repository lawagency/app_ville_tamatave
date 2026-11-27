"use client";

import type { ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

export default function SectionRepliable({
  titre,
  icon: Icon,
  count,
  children,
}: {
  titre: string;
  icon: LucideIcon;
  count?: number;
  children: ReactNode;
}) {
  return (
    <details className="group card overflow-hidden p-0" open>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-6 py-4 font-semibold text-text-main focus-visible:outline-2 focus-visible:outline-primary">
        <Icon className="size-4 text-primary" />
        <span>{titre}</span>
        {count !== undefined && (
          <span className="rounded-sm bg-background px-2 py-0.5 text-xs text-text-muted">
            {count}
          </span>
        )}
        <ChevronDown className="ml-auto size-4 text-text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border">{children}</div>
    </details>
  );
}

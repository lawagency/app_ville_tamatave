"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { documentsRoutes } from "@/lib/apiRoutes";
import type { Document } from "@/types";

type EntityType = "chauffeur" | "proprietaire";
type DocumentResponse = Document[] | { data?: Document[] };

export function useEntityDocuments(entityType: EntityType, entityId?: number) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const refresh = useCallback(async () => {
    if (!entityId) {
      setDocuments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(undefined);
    try {
      const response = await api<DocumentResponse>(
        `${documentsRoutes.list}?${entityType}_id=${entityId}`,
      );
      const rows = Array.isArray(response) ? response : response.data ?? [];
      setDocuments(
        rows.filter((document) =>
          Number(entityType === "chauffeur" ? document.chauffeur_id : document.proprietaire_id) === entityId,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible de charger les documents.");
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  }, [entityId, entityType]);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);

  return { documents, loading, error, refresh };
}

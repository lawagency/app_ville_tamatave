import { api } from "@/lib/api";
import { controlesRoutes } from "@/lib/apiRoutes";
import type { Anomalie, Controle, QrCodeScanResult } from "@/types";

const DB_NAME = "ville_toamasina_portail";
const DB_VERSION = 1;
const STORE_QR = "qr_cache";
const STORE_CONTROLES = "controles_queue";

export type QueuedControle = {
  local_key: string;
  type_controle: Controle["type_controle"];
  resultat: Controle["resultat"];
  vehicule_id?: number;
  chauffeur_id?: number;
  proprietaire_id?: number;
  observations?: string;
  anomalies?: Anomalie[];
  latitude?: number;
  longitude?: number;
  created_at: string;
};

type SyncItemResponse = {
  success: boolean;
  local_key?: string;
  deja_synchronise?: boolean;
  error?: string;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB indisponible"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_QR)) {
        db.createObjectStore(STORE_QR, { keyPath: "code" });
      }
      if (!db.objectStoreNames.contains(STORE_CONTROLES)) {
        db.createObjectStore(STORE_CONTROLES, { keyPath: "local_key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Erreur IndexedDB"));
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("Erreur transaction IndexedDB"));
        tx.oncomplete = () => db.close();
      }),
  );
}

export async function cacheQrScan(code: string, data: QrCodeScanResult): Promise<void> {
  try {
    await runTx(STORE_QR, "readwrite", (store) =>
      store.put({ code, data, cachedAt: Date.now() }),
    );
  } catch {
    // Cache optionnel : ne jamais bloquer l'affichage
  }
}

export async function getCachedQrScan(code: string): Promise<QrCodeScanResult | null> {
  try {
    const entry = await runTx<{ code: string; data: QrCodeScanResult } | undefined>(
      STORE_QR,
      "readonly",
      (store) => store.get(code),
    );
    return entry?.data ?? null;
  } catch {
    return null;
  }
}

export async function queueOfflineControle(
  payload: Omit<QueuedControle, "local_key" | "created_at">,
): Promise<QueuedControle> {
  const item: QueuedControle = {
    ...payload,
    local_key:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    created_at: new Date().toISOString(),
  };
  await runTx(STORE_CONTROLES, "readwrite", (store) => store.put(item));
  return item;
}

export async function getQueuedControles(): Promise<QueuedControle[]> {
  try {
    return await runTx<QueuedControle[]>(STORE_CONTROLES, "readonly", (store) => store.getAll());
  } catch {
    return [];
  }
}

export async function clearQueuedControles(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CONTROLES, "readwrite");
    const store = tx.objectStore(STORE_CONTROLES);
    for (const key of keys) {
      store.delete(key);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Erreur suppression file d'attente"));
    };
  });
}

export async function syncQueuedControles(): Promise<{ synced: number; failed: number }> {
  const queue = await getQueuedControles();
  if (queue.length === 0) return { synced: 0, failed: 0 };

  const payload = queue.map((item) => ({
    local_key: item.local_key,
    type_controle: item.type_controle,
    resultat: item.resultat,
    ...(item.vehicule_id ? { vehicule_id: item.vehicule_id } : {}),
    ...(item.chauffeur_id ? { chauffeur_id: item.chauffeur_id } : {}),
    ...(item.proprietaire_id ? { proprietaire_id: item.proprietaire_id } : {}),
    ...(item.observations ? { observations: item.observations } : {}),
    ...(item.anomalies?.length ? { anomalies: item.anomalies } : {}),
    ...(item.latitude !== undefined ? { latitude: item.latitude } : {}),
    ...(item.longitude !== undefined ? { longitude: item.longitude } : {}),
  }));

  const results = await api<SyncItemResponse[]>(controlesRoutes.sync, "POST", payload);
  const reussis = (Array.isArray(results) ? results : [])
    .filter((r) => r.success && r.local_key)
    .map((r) => r.local_key as string);

  if (reussis.length > 0) {
    await clearQueuedControles(reussis);
  }

  return {
    synced: reussis.length,
    failed: Math.max(0, queue.length - reussis.length),
  };
}

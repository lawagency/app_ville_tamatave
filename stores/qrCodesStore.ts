import { api } from "@/lib/api";
import { createCrudStore } from "./createCrudStore";
import { qrCodesRoutes } from "@/lib/apiRoutes";
import type { QrCode } from "@/types";

const baseStore = createCrudStore<QrCode>(qrCodesRoutes.list);

export const useQrCodesStore = baseStore;

export async function revokeQrCode(id: number, motif?: string) {
  const motifPropre = motif?.trim();
  const res = await api<QrCode>(
    qrCodesRoutes.revoke(id),
    "PATCH",
    motifPropre ? { motif: motifPropre } : {},
  );
  await baseStore.getState().fetchAll({ force: true });
  return res;
}

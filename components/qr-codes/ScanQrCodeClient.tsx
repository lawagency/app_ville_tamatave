"use client";

import { use } from "react";
import { redirect } from "next/navigation";

function ScanClient({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  redirect(`/scan/${encodeURIComponent(code)}`);
  return null as never;
}

export default function ScanQrCodeClient({ params }: { params: Promise<{ code: string }> }) {
  return <ScanClient params={params} />;
}
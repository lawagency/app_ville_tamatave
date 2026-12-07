import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { documentsRoutes } from "@/lib/apiRoutes";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// TODO: Implémenter la génération PDF réelle avec pdfkit ou une autre librairie

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/documents/[id]/pdf">,
) {
  try {
    const session = await auth(request);
    if (!session?.user) {
      return NextResponse.json({ success: false, message: "Non autorisé" }, { status: 401 });
    }

    const { template = "standard" } = await request.json().catch(() => ({}));
    const { id: documentId } = await ctx.params;

    const docRes = await fetch(`${API_URL}${documentsRoutes.detail(documentId)}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });
    if (!docRes.ok) {
      return NextResponse.json(
        { success: false, message: "Document introuvable" },
        { status: docRes.status === 404 ? 404 : 502 },
      );
    }

    // Pour l'instant, on retourne l'URL de téléchargement existante
    return NextResponse.json({
      success: true,
      data: {
        url: `/api/documents/${documentId}/telecharger`,
        template,
      },
    });
  } catch (error) {
    console.error("Erreur génération PDF:", error);
    return NextResponse.json(
      { success: false, message: "Erreur lors de la génération du PDF" },
      { status: 500 }
    );
  }
}

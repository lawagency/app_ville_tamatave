import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    // Vérifier l'authentification
    const session = await auth(request);
    if (!session?.user) {
      return NextResponse.json({ success: false, message: "Non autorisé" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ success: false, message: "Aucun fichier reçu" }, { status: 400 });
    }

    // Vérifier le type MIME
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, message: "Type de fichier non autorisé (PDF, JPG, PNG, WebP uniquement)" },
        { status: 400 }
      );
    }

    // Aucune limite de taille n'est appliquée ici.
    // Les fichiers volumineux seront stockés en mode streaming si nécessaire

    // Lire le contenu du fichier (prêt pour un stockage streaming/disque)
    await file.arrayBuffer();

    // Ici, on devrait sauvegarder le fichier via le service de stockage
    // Pour l'instant, on simule la sauvegarde
    const timestamp = Date.now();
    const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
    const fileName = `doc-${timestamp}.${ext}`;
    const relativePath = `documents/${fileName}`;

    // En production, utiliser le StorageService pour sauvegarder
    // const chemin = await storageService.saveFile(buffer, 'documents', '', 'doc');

    return NextResponse.json({
      success: true,
      data: {
        id: timestamp.toString(),
        path: relativePath,
        url: `/api/documents/${timestamp}/file`,
        originalName: file.name,
        size: file.size,
        mimetype: file.type,
      },
    });
  } catch (error) {
    console.error("Erreur upload document:", error);
    return NextResponse.json(
      { success: false, message: "Erreur lors de l'upload" },
      { status: 500 }
    );
  }
}
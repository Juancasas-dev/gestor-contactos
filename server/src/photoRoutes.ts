// Ruta para ver las fotos: /api/photos/<nombre>. Requiere sesión.
import { Router } from "express";
import { isPhotoName, UPLOADS_DIR } from "./photo.js";
import { requireAuth } from "./requireAuth.js";

export const photoRouter = Router();

photoRouter.get("/:fileName", requireAuth, (req, res) => {
  const fileName = String(req.params.fileName);
  const notFound = () => res.status(404).json({ error: "Foto no encontrada" });

  if (!isPhotoName(fileName)) {
    notFound();
    return;
  }

  res.sendFile(
    fileName,
    {
      root: UPLOADS_DIR,
      cacheControl: false, // usamos la cabecera de abajo
      headers: {
        // El navegador debe volver a preguntar (y pasar por requireAuth) cada vez.
        "Cache-Control": "private, no-cache",
        // Que trate el archivo como lo que dice ser, sin adivinar.
        "X-Content-Type-Options": "nosniff",
      },
    },
    (error) => {
      if (error && !res.headersSent) notFound();
    },
  );
});

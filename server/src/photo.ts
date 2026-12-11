// Fotos de los contactos: recibir, revisar, guardar y borrar.
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RequestHandler } from "express";
import multer from "multer";

export const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5 MB

// Carpeta privada en la raíz del proyecto (no está en git ni se publica).
export const UPLOADS_DIR = path.resolve(import.meta.dirname, "../../uploads");

// ---------- Recibir ----------

// La foto se queda en memoria: no toca el disco hasta haberla revisado.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE, files: 1, fields: 5 },
}).single("photo"); // nombre del campo en el formulario

// Deja el archivo en req.file y traduce los errores a mensajes claros.
export const receivePhoto: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
    if (!error) return next();

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      // 413: lo enviado es demasiado grande
      res.status(413).json({ errors: { photo: "La foto no puede pesar más de 5 MB" } });
      return;
    }
    res.status(400).json({ errors: { photo: "No se pudo recibir la foto. Envía un solo archivo" } });
  });
};

// ---------- Revisar ----------

function hasBytes(buffer: Buffer, bytes: number[], position = 0): boolean {
  return bytes.every((byte, i) => buffer[position + i] === byte);
}

// Mira los primeros bytes del archivo (su "firma"), no su nombre ni lo que
// diga el navegador. Devuelve la extensión, o null si no es un formato admitido.
export function detectImageType(buffer: Buffer): "jpg" | "png" | "webp" | null {
  if (hasBytes(buffer, [0xff, 0xd8, 0xff])) return "jpg";
  if (hasBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // WEBP: "RIFF", 4 bytes con el tamaño y luego "WEBP"
  if (hasBytes(buffer, [...Buffer.from("RIFF")]) && hasBytes(buffer, [...Buffer.from("WEBP")], 8)) {
    return "webp";
  }
  return null;
}

// ---------- Guardar y borrar ----------

// Solo los nombres que genera savePhoto: un identificador aleatorio y la extensión.
// Así nadie puede pedir ni borrar otro archivo (p. ej. "../.env").
export function isPhotoName(name: string): boolean {
  return /^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name);
}

// Guarda la foto y devuelve su nombre. Devuelve null si no es una imagen admitida.
export async function savePhoto(buffer: Buffer): Promise<string | null> {
  const type = detectImageType(buffer);
  if (!type) return null;

  const fileName = `${randomUUID()}.${type}`;
  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(path.join(UPLOADS_DIR, fileName), buffer);
  return fileName;
}

export async function deletePhoto(fileName: string): Promise<void> {
  if (!isPhotoName(fileName)) return;
  // force: no falla si el archivo ya no existe
  await rm(path.join(UPLOADS_DIR, fileName), { force: true });
}

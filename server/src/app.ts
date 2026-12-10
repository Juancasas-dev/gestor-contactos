import { existsSync } from "node:fs";
import path from "node:path";
import express from "express";

// Carpeta donde Vite deja el frontend compilado.
// La ruta relativa sirve igual desde server/src (desarrollo) y server/dist (producción).
const clientDist = path.resolve(import.meta.dirname, "../../client/dist");

export const app = express();

// Convierte el cuerpo JSON de las peticiones en req.body.
app.use(express.json());

// Ruta de salud: sirve para comprobar que la API responde.
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Una ruta /api que no existe responde 404 en JSON, nunca el HTML del frontend.
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

// Si el frontend está compilado, Express lo sirve (un solo proceso en producción).
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));

  // Cualquier otra dirección devuelve index.html y React decide qué mostrar.
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

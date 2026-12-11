import { existsSync } from "node:fs";
import path from "node:path";
import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler } from "express";
import { authRouter } from "./auth.js";
import { contactRouter } from "./contactRoutes.js";
import { photoRouter } from "./photoRoutes.js";

// Carpeta donde Vite deja el frontend compilado.
// La ruta relativa sirve igual desde server/src (desarrollo) y server/dist (producción).
const clientDist = path.resolve(import.meta.dirname, "../../client/dist");

export const app = express();

// No anunciar en cada respuesta qué tecnología usa el servidor.
app.disable("x-powered-by");

// Convierte el cuerpo JSON de las peticiones en req.body.
app.use(express.json());
// Convierte la cabecera Cookie en req.cookies.
app.use(cookieParser());

// Ruta de salud: sirve para comprobar que la API responde.
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/contacts", contactRouter);
app.use("/api/photos", photoRouter);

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

// Errores no previstos: se registran en el servidor y al navegador solo le
// llega un mensaje genérico, sin detalles internos.
const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  // Los errores del cliente (p. ej. un JSON mal escrito) traen un status 4xx.
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({
    error: status === 500 ? "Error interno del servidor" : "Petición no válida",
  });
};

// Debe registrarse al final.
app.use(errorHandler);

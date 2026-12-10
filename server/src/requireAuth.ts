// Filtro que se pone delante de las rutas privadas.
import type { RequestHandler } from "express";
import { findSession, SESSION_COOKIE, setSessionCookie } from "./session.js";

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies[SESSION_COOKIE];
  const session = typeof token === "string" ? await findSession(token) : null;

  if (typeof token !== "string" || !session) {
    res.status(401).json({ error: "No autorizado" });
    return;
  }

  // Si la sesión se renovó, la cookie también debe durar 30 días más.
  if (session.renewed) setSessionCookie(res, token);

  // La ruta que sigue puede saber quién es el usuario.
  res.locals.user = session.user;
  next();
};

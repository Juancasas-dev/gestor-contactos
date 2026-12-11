// Rutas de autenticación: /api/auth/...
import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { prisma } from "./db.js";
import { hashPassword, verifyPassword } from "./password.js";
import { requireAuth } from "./requireAuth.js";
import {
  clearSessionCookie,
  createSession,
  deleteSession,
  SESSION_COOKIE,
  setSessionCookie,
} from "./session.js";

// 5 intentos fallidos cada 15 minutos por dirección IP.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true, // los inicios de sesión correctos no cuentan
  standardHeaders: "draft-8", // informa el límite en las cabeceras
  legacyHeaders: false,
  message: { error: "Demasiados intentos fallidos. Inténtalo de nuevo en 15 minutos." },
});

// Hash de relleno: si el correo no existe, igual se verifica contra él, para que
// la respuesta tarde lo mismo y no revele qué correos están registrados.
const dummyHash = await hashPassword("usuario-inexistente");

// Avisa qué falta. Va ANTES del límite: dejar campos vacíos no es un intento.
const requireCredentials: RequestHandler = (req, res, next) => {
  const { email, password } = req.body ?? {};
  const hasEmail = typeof email === "string" && email.trim() !== "";
  const hasPassword = typeof password === "string" && password !== "";

  if (hasEmail && hasPassword) return next();

  let error = "Ingresa tu correo y contraseña";
  if (hasEmail) error = "Ingresa tu contraseña";
  if (hasPassword) error = "Ingresa tu correo";
  res.status(400).json({ error });
};

export const authRouter = Router();

authRouter.post("/login", requireCredentials, loginLimiter, async (req, res) => {
  // requireCredentials ya comprobó que ambos son textos con contenido.
  const { email, password }: { email: string; password: string } = req.body;

  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  const passwordOk = await verifyPassword(user?.passwordHash ?? dummyHash, password);

  // El mismo mensaje para los dos errores.
  if (!user || !passwordOk) {
    res.status(401).json({ error: "Credenciales incorrectas" });
    return;
  }

  setSessionCookie(res, await createSession(user.id));
  res.json({ user: { id: user.id, email: user.email } });
});

authRouter.post("/logout", async (req, res) => {
  const token: unknown = req.cookies[SESSION_COOKIE];
  if (typeof token === "string") await deleteSession(token);
  clearSessionCookie(res);
  res.status(204).end(); // 204: salió bien y no hay nada que devolver
});

authRouter.get("/me", requireAuth, (_req, res) => {
  res.json({ user: res.locals.user });
});

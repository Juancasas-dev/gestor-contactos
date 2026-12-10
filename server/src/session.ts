// Sesiones guardadas en la base de datos.
// El navegador tiene el token (en una cookie); la base solo tiene su hash.
import { createHash, randomBytes } from "node:crypto";
import type { CookieOptions, Response } from "express";
import { config } from "./config.js";
import { prisma } from "./db.js";

export const SESSION_COOKIE = "session";

const ONE_DAY = 24 * 60 * 60 * 1000; // en milisegundos
const SESSION_DURATION = 30 * ONE_DAY;

const cookieOptions: CookieOptions = {
  httpOnly: true, // JavaScript no puede leerla
  sameSite: "lax", // otra web no puede enviar POST con ella
  secure: config.cookieSecure, // true: solo viaja por HTTPS
  path: "/",
};

export function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_DURATION });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

// SHA-256 basta (y es rápido) porque el token es aleatorio e imposible de adivinar.
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function newExpiry(): Date {
  return new Date(Date.now() + SESSION_DURATION);
}

// Crea una sesión y devuelve el token que irá en la cookie.
export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt: newExpiry() },
  });
  return token;
}

// Devuelve el usuario de una sesión vigente, o null.
export async function findSession(token: string) {
  const tokenHash = hashToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    // Solo id y correo: el hash de la contraseña nunca sale de aquí.
    include: { user: { select: { id: true, email: true } } },
  });
  if (!session) return null;

  const timeLeft = session.expiresAt.getTime() - Date.now();
  if (timeLeft <= 0) {
    await prisma.session.deleteMany({ where: { tokenHash } });
    return null;
  }

  // Renovación: vuelve a 30 días, escribiendo en la base como máximo una vez al día.
  const renewed = timeLeft < SESSION_DURATION - ONE_DAY;
  if (renewed) {
    await prisma.session.updateMany({
      where: { tokenHash },
      data: { expiresAt: newExpiry() },
    });
  }

  return { user: session.user, renewed };
}

export async function deleteSession(token: string) {
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

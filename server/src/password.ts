// Contraseñas con argon2id. Lo usan el seed y el login.
import argon2 from "argon2";

// Devuelve un texto que incluye el algoritmo, sus parámetros, una sal
// aleatoria y el hash. Es lo único que se guarda en la base.
export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

// Vuelve a calcular el hash con la misma sal y compara.
export function verifyPassword(hash: string, password: string): Promise<boolean> {
  return argon2.verify(hash, password);
}

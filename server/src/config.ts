// Único lugar donde se leen las variables de entorno.
// El resto del código importa `config` y no usa process.env directamente.

// Si falta una variable obligatoria, el servidor se detiene con un mensaje claro.
export function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable ${name} en el archivo .env`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required("DATABASE_URL"),
  cookieSecure: process.env.COOKIE_SECURE === "true",
};

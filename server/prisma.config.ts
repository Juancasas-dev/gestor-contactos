// Configuración de los comandos de Prisma (migrate, generate).
import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "prisma/config";

// Prisma no lee .env por sí solo: cargamos el de la raíz del proyecto.
const envFile = path.resolve(import.meta.dirname, "../.env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts", // lo ejecuta `prisma db seed`
  },
  datasource: { url: process.env.DATABASE_URL },
});

import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "./config.js";
import { PrismaClient } from "./generated/prisma/client.js";

// El adaptador es el que habla con PostgreSQL; Prisma lo usa por debajo.
const adapter = new PrismaPg({ connectionString: config.databaseUrl });

// Única conexión a la base: todo el código importa `prisma` desde aquí.
export const prisma = new PrismaClient({ adapter });

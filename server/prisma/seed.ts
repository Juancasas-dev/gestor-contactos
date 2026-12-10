// Crea los dos usuarios de prueba con las credenciales del archivo .env.
// Se puede ejecutar varias veces: no duplica usuarios ni cambia los que ya existen.
import { required } from "../src/config.js";
import { prisma } from "../src/db.js";
import { hashPassword } from "../src/password.js";

const users = [1, 2].map((n) => ({
  // El correo se normaliza igual que lo hará el login.
  email: required(`SEED_USER${n}_EMAIL`).trim().toLowerCase(),
  password: required(`SEED_USER${n}_PASSWORD`),
}));

if (users[0].email === users[1].email) {
  throw new Error("SEED_USER1_EMAIL y SEED_USER2_EMAIL deben ser distintos");
}

try {
  const before = await prisma.user.count();

  for (const { email, password } of users) {
    // upsert = "actualiza o inserta", buscando por el correo.
    await prisma.user.upsert({
      where: { email },
      update: {}, // ya existe: no se toca nada
      create: { email, passwordHash: await hashPassword(password) },
    });
    console.log(`Usuario listo: ${email}`);
  }

  const after = await prisma.user.count();
  console.log(`Creados ahora: ${after - before}. Total de usuarios: ${after}.`);
} finally {
  // Cierra la conexión para que el comando termine.
  await prisma.$disconnect();
}

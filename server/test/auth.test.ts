// Pruebas de los avisos del login y del límite de intentos. Necesitan la base
// encendida (no crean ni modifican datos).
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, test } from "node:test";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

let server: ReturnType<typeof app.listen>;
let url: string;

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/auth/login`;
});

after(async () => {
  server.close();
  await prisma.$disconnect();
});

async function login(body: object) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const { error }: any = await response.json();
  return { status: response.status, error };
}

const filled = { email: "nadie@prueba.test", password: "incorrecta" };

describe("login", () => {
  // Las dos pruebas comparten el contador de intentos y van en orden.
  test("avisa qué campo falta", async () => {
    const cases: [object, string][] = [
      [{ email: "", password: "" }, "Ingresa tu correo y contraseña"],
      [{}, "Ingresa tu correo y contraseña"],
      [{ email: "", password: "algo" }, "Ingresa tu correo"],
      [{ email: "   ", password: "algo" }, "Ingresa tu correo"],
      [{ email: "ana@example.com", password: "" }, "Ingresa tu contraseña"],
    ];
    for (const [body, message] of cases) {
      assert.deepEqual(await login(body), { status: 400, error: message }, JSON.stringify(body));
    }
  });

  test("los campos vacíos no cuentan para el límite de 5 intentos", async () => {
    for (let i = 0; i < 10; i++) await login({ email: "", password: "" });

    // Todavía quedan los 5 intentos completos.
    for (let i = 1; i <= 5; i++) {
      assert.deepEqual(
        await login(filled),
        { status: 401, error: "Credenciales incorrectas" },
        `intento ${i}`,
      );
    }
    assert.equal((await login(filled)).status, 429);
  });
});

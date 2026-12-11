// Pruebas de la API de contactos de punta a punta. Necesitan la base encendida.
// Crean sus propios usuarios y contactos, y al final los borran.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";
import { deletePhoto, UPLOADS_DIR } from "../src/photo.js";
import { createSession } from "../src/session.js";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

// Datos poco probables, para no chocar con los que hayas creado a mano.
const ana = {
  type: "CLIENTE",
  firstName: "José Zzprueba",
  lastName: "Muñoz D'Angelo",
  dni: "99000001",
  phones: [
    { type: "CELULAR", number: "999000001" },
    { type: "FIJO", number: "016660000" },
  ],
  emails: ["zz.uno@prueba.test"],
};
const luis = {
  type: "PROVEEDOR",
  firstName: "Luis Zzprueba",
  lastName: "Pérez",
  dni: "99000002",
  phones: [{ type: "CELULAR", number: "999000002" }],
  emails: ["zz_dos@prueba.test"],
};

const EMAIL_A = "zz.usuario.a@prueba.test";
const EMAIL_B = "zz.usuario.b@prueba.test";

let server: ReturnType<typeof app.listen>;
let base: string;
let cookieA: string;
let cookieB: string;

// Borra todo lo que crean estas pruebas (también si quedó de una ejecución anterior).
async function cleanUp() {
  const users = await prisma.user.findMany({ where: { email: { in: [EMAIL_A, EMAIL_B] } } });
  const ids = users.map((u) => u.id);
  const contacts = await prisma.contact.findMany({ where: { createdById: { in: ids } } });
  for (const contact of contacts) await deletePhoto(contact.photoFile);
  await prisma.contact.deleteMany({ where: { createdById: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

async function newSession(email: string) {
  const user = await prisma.user.create({ data: { email, passwordHash: "no-se-usa" } });
  return `session=${await createSession(user.id)}`;
}

before(async () => {
  await cleanUp();
  cookieA = await newSession(EMAIL_A);
  cookieB = await newSession(EMAIL_B);
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/contacts`;
});

after(async () => {
  await cleanUp();
  server.close();
  await prisma.$disconnect();
});

function call(method: string, url = "", cookie = cookieA, body?: FormData) {
  return fetch(base + url, { method, headers: { cookie }, body });
}

function form(data: object, photo: Buffer | null = png) {
  const body = new FormData();
  body.append("data", JSON.stringify(data));
  if (photo) body.append("photo", new Blob([new Uint8Array(photo)]), "foto.png");
  return body;
}

async function json(response: Response, status: number) {
  const body: any = await response.json();
  assert.equal(response.status, status, JSON.stringify(body));
  return body;
}

// Los ids que devuelve la lista (o la de eliminados) para una búsqueda.
async function idsFor(query: string, list = "") {
  const body = await json(await call("GET", `${list}?${query}`), 200);
  return body.contacts.map((c: { id: number }) => c.id);
}

const photoPath = (contact: { photoUrl: string }) =>
  path.join(UPLOADS_DIR, path.basename(contact.photoUrl));

const photoCount = async () => (await readdir(UPLOADS_DIR).catch(() => [])).length;

describe("API de contactos", () => {
  let first: any; // el contacto de `ana`

  test("sin sesión, todas las rutas responden 401", async () => {
    const routes = [
      ["GET", ""],
      ["GET", "/deleted"],
      ["GET", "/1"],
      ["POST", ""],
      ["PUT", "/1"],
      ["DELETE", "/1"],
      ["POST", "/1/restore"],
    ];
    for (const [method, url] of routes) {
      const response = await call(method, url, "");
      assert.equal(response.status, 401, `${method} ${url}`);
    }
  });

  test("crear exige una foto válida y datos correctos", async () => {
    const photosBefore = await photoCount();

    let body = await json(await call("POST", "", cookieA, form(ana, null)), 400);
    assert.equal(body.errors.photo, "La foto es obligatoria");

    body = await json(await call("POST", "", cookieA, form(ana, Buffer.from("no soy foto"))), 400);
    assert.equal(body.errors.photo, "La foto debe ser JPG, PNG o WEBP");

    body = await json(await call("POST", "", cookieA, form({ ...ana, dni: "123" })), 400);
    assert.ok(body.errors.dni);

    assert.equal(await photoCount(), photosBefore, "no debe quedar ninguna foto");
  });

  test("crea un contacto y anota el usuario de la sesión como autor", async () => {
    const data = { ...ana, createdById: 1 }; // intento de falsear el autor
    first = (await json(await call("POST", "", cookieA, form(data)), 201)).contact;
    assert.equal(first.createdBy, EMAIL_A);
    assert.equal(first.updatedBy, EMAIL_A);
    assert.deepEqual(first.emails, ana.emails);
    assert.ok(existsSync(photoPath(first)));
  });

  test("no permite repetir DNI, celular ni correo", async () => {
    const photosBefore = await photoCount();
    const repeated = { ...luis, dni: ana.dni, phones: [ana.phones[0]], emails: ana.emails };
    const body = await json(await call("POST", "", cookieA, form(repeated)), 409);
    assert.deepEqual(body.errors, {
      dni: "Este DNI ya pertenece a otro contacto",
      "phones.0.number": "Este celular ya pertenece a otro contacto",
      "emails.0": "Este correo ya pertenece a otro contacto",
    });
    assert.equal(await photoCount(), photosBefore);
  });

  test("permite compartir el teléfono fijo", async () => {
    const data = { ...luis, phones: [...luis.phones, ana.phones[1]] };
    await json(await call("POST", "", cookieA, form(data)), 201);
  });

  test("busca sin distinguir mayúsculas ni tildes, en todos los campos", async () => {
    for (const search of ["jose zzprueba", "MUNOZ", "Muñoz", "d’angelo", ana.dni, "999000001", "zz.uno@"]) {
      assert.deepEqual(await idsFor(`search=${encodeURIComponent(search)}`), [first.id], search);
    }
    assert.equal((await idsFor("search=zzprueba")).length, 2);
    assert.deepEqual(await idsFor("search=zzprueba&type=CLIENTE"), [first.id]);
    assert.deepEqual(await idsFor("search=zzprueba+noexiste"), []);
  });

  test("trata %, _ y \\ como texto, no como comodines", async () => {
    // Con comodines, estas búsquedas encontrarían contactos; como texto, ninguno.
    for (const search of ["zz%uno", "zz_uno", "zz.uno\\"]) {
      assert.deepEqual(await idsFor(`search=${encodeURIComponent(search)}`), [], search);
    }
    // Un correo que sí tiene "_" se encuentra.
    assert.equal((await idsFor("search=zz_dos")).length, 1);
  });

  test("muestra el detalle, y 404 si no existe", async () => {
    const body = await json(await call("GET", `/${first.id}`), 200);
    assert.equal(body.contact.dni, ana.dni);
    await json(await call("GET", "/999999"), 404);
    await json(await call("GET", "/abc"), 404);
  });

  test("editar sin foto la conserva, y anota quién modificó", async () => {
    const data = { ...ana, firstName: "Josué Zzprueba" };
    const { contact } = await json(await call("PUT", `/${first.id}`, cookieB, form(data, null)), 200);
    assert.equal(contact.firstName, "Josué Zzprueba");
    assert.equal(contact.photoUrl, first.photoUrl);
    assert.equal(contact.createdBy, EMAIL_A);
    assert.equal(contact.updatedBy, EMAIL_B);
    assert.deepEqual(await idsFor("search=josue"), [first.id]);
    first = contact;
  });

  test("editar con foto nueva borra la anterior", async () => {
    const oldPhoto = photoPath(first);
    const { contact } = await json(await call("PUT", `/${first.id}`, cookieA, form(ana)), 200);
    assert.equal(existsSync(oldPhoto), false);
    assert.ok(existsSync(photoPath(contact)));
    first = contact;
  });

  test("eliminar lo oculta, pero conserva la fila y la foto", async () => {
    assert.equal((await call("DELETE", `/${first.id}`, cookieB)).status, 204);

    assert.deepEqual(await idsFor(""), (await idsFor("")).filter((id: number) => id !== first.id));
    assert.deepEqual(await idsFor(`search=${ana.dni}`), []);
    await json(await call("GET", `/${first.id}`), 404);
    await json(await call("PUT", `/${first.id}`, cookieA, form(ana, null)), 404);
    await json(await call("DELETE", `/${first.id}`), 404);

    const row = await prisma.contact.findUniqueOrThrow({
      where: { id: first.id },
      include: { deletedBy: true },
    });
    assert.ok(row.deletedAt);
    assert.equal(row.deletedBy?.email, EMAIL_B);
    assert.ok(existsSync(photoPath(first)));
  });

  test("aparece en la lista de eliminados, con quién y cuándo", async () => {
    const body = await json(await call("GET", `/deleted?search=${ana.dni}`), 200);
    assert.equal(body.contacts.length, 1);
    assert.equal(body.contacts[0].deletedBy, EMAIL_B);
    assert.ok(body.contacts[0].deletedAt);
  });

  test("sus datos siguen reservados y el 409 dice que se puede restaurar", async () => {
    const data = { ...ana, firstName: "Otro" };
    const body = await json(await call("POST", "", cookieA, form(data)), 409);
    assert.deepEqual(body.errors, {
      dni: "Este DNI pertenece a un contacto eliminado que se puede restaurar",
      "phones.0.number": "Este celular pertenece a un contacto eliminado que se puede restaurar",
      "emails.0": "Este correo pertenece a un contacto eliminado que se puede restaurar",
    });
    assert.deepEqual(body.deletedContactIds, [first.id]);
  });

  test("restaurar lo devuelve a la lista", async () => {
    const { contact } = await json(await call("POST", `/${first.id}/restore`), 200);
    assert.equal(contact.deletedAt, null);
    assert.equal(contact.deletedBy, null);
    assert.equal(contact.updatedAt, first.updatedAt); // no cambió sus datos
    assert.deepEqual(await idsFor(`search=${ana.dni}`), [first.id]);
    assert.deepEqual(await idsFor(`search=${ana.dni}`, "/deleted"), []);
    await json(await call("POST", `/${first.id}/restore`), 404); // ya no está eliminado
  });

  test("dos creaciones a la vez con el mismo DNI: solo una se guarda", async () => {
    const photosBefore = await photoCount();
    const make = (n: number) => ({
      ...luis,
      dni: "99000003",
      phones: [{ type: "CELULAR", number: `99900001${n}` }],
      emails: [`zz.a${n}@prueba.test`],
    });
    const responses = await Promise.all([1, 2].map((n) => call("POST", "", cookieA, form(make(n)))));
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    assert.equal(await photoCount(), photosBefore + 1);
  });
});

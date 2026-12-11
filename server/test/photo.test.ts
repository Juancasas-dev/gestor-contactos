// Pruebas del módulo de fotos. No necesitan la base de datos.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import express from "express";
import {
  deletePhoto,
  detectImageType,
  isPhotoName,
  MAX_PHOTO_SIZE,
  receivePhoto,
  savePhoto,
  UPLOADS_DIR,
} from "../src/photo.js";

// Los primeros bytes de cada formato, seguidos de relleno.
const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const webp = Buffer.from("RIFF\0\0\0\0WEBPVP8 ", "latin1");

describe("contenido real de la foto", () => {
  test("reconoce JPG, PNG y WEBP", () => {
    assert.equal(detectImageType(jpg), "jpg");
    assert.equal(detectImageType(png), "png");
    assert.equal(detectImageType(webp), "webp");
  });

  test("rechaza un texto, aunque se llame foto.jpg", () => {
    assert.equal(detectImageType(Buffer.from("esto no es una imagen")), null);
  });

  test("rechaza otros formatos", () => {
    assert.equal(detectImageType(Buffer.from("GIF89a......")), null);
    assert.equal(detectImageType(Buffer.from("%PDF-1.7....")), null);
    // También es un archivo RIFF, pero de audio.
    assert.equal(detectImageType(Buffer.from("RIFF\0\0\0\0WAVEfmt ", "latin1")), null);
  });

  test("rechaza un archivo vacío o cortado", () => {
    assert.equal(detectImageType(Buffer.alloc(0)), null);
    assert.equal(detectImageType(Buffer.from([0xff, 0xd8])), null);
  });
});

describe("guardar y borrar", () => {
  test("guarda con un nombre aleatorio y luego borra del disco", async () => {
    const fileName = await savePhoto(png);
    assert.ok(fileName && isPhotoName(fileName) && fileName.endsWith(".png"));

    const filePath = path.join(UPLOADS_DIR, fileName);
    assert.deepEqual(await readFile(filePath), png);

    await deletePhoto(fileName);
    assert.equal(existsSync(filePath), false);
  });

  test("no guarda lo que no es una imagen", async () => {
    assert.equal(await savePhoto(Buffer.from("hola")), null);
  });

  test("borrar una foto que ya no existe no falla", async () => {
    await deletePhoto("00000000-0000-0000-0000-000000000000.jpg");
  });

  test("solo admite nombres generados por la app", () => {
    for (const name of ["../.env", "..%2F.env", "foto.jpg", "a.exe", ""]) {
      assert.equal(isPhotoName(name), false, name);
    }
  });
});

describe("tamaño al subir", () => {
  // Un servidor mínimo que solo recibe la foto, en un puerto libre.
  const app = express();
  app.post("/", receivePhoto, (req, res) => {
    res.json({ size: req.file?.size });
  });
  let server: ReturnType<typeof app.listen>;
  let url: string;

  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => resolve());
    });
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  });
  after(() => {
    server.close();
  });

  function send(...sizes: number[]) {
    const form = new FormData();
    for (const size of sizes) {
      form.append("photo", new Blob([new Uint8Array(size)]), "foto.jpg");
    }
    return fetch(url, { method: "POST", body: form });
  }

  test("acepta exactamente 5 MB", async () => {
    const response = await send(MAX_PHOTO_SIZE);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { size: MAX_PHOTO_SIZE });
  });

  test("rechaza más de 5 MB", async () => {
    const response = await send(MAX_PHOTO_SIZE + 1);
    assert.equal(response.status, 413);
  });

  test("rechaza dos fotos a la vez", async () => {
    const response = await send(10, 10);
    assert.equal(response.status, 400);
  });
});

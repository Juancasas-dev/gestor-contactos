// Pruebas generales del servidor.
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { app } from "../src/app.js";

test("las respuestas no anuncian que el servidor usa Express", async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;

  const response = await fetch(`http://127.0.0.1:${port}/api/health`);
  server.close();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-powered-by"), null);
});

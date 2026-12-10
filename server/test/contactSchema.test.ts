// Pruebas de las reglas de validación. Se ejecutan con: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { validateContact } from "../src/contactSchema.js";

// Un contacto correcto. Cada prueba cambia solo lo que quiere comprobar.
const valid = {
  type: "CLIENTE",
  firstName: "María José",
  lastName: "Muñoz Güemes",
  dni: "01234567",
  phones: [{ type: "CELULAR", number: "987654321" }],
  emails: ["maria@example.com"],
};

function accept(changes: object) {
  const result = validateContact({ ...valid, ...changes });
  assert.ok(result.success, `debía aceptarse: ${JSON.stringify(changes)}`);
  return result.data;
}

function reject(changes: object, field: string) {
  const result = validateContact({ ...valid, ...changes });
  assert.ok(!result.success, `debía rechazarse: ${JSON.stringify(changes)}`);
  assert.ok(result.errors[field], `se esperaba un error en "${field}"`);
}

const cel = (number: string) => ({ type: "CELULAR", number });
const fijo = (number: string) => ({ type: "FIJO", number });

describe("contacto", () => {
  test("acepta un contacto válido", () => {
    accept({});
    accept({ type: "PROVEEDOR" });
  });

  test("rechaza un tipo desconocido", () => {
    reject({ type: "AMIGO" }, "type");
  });

  test("descarta campos que no pertenecen al formulario", () => {
    const data = accept({ createdById: 99 });
    assert.equal("createdById" in data, false);
  });

  test("con datos vacíos indica un error en cada campo", () => {
    const result = validateContact({});
    assert.ok(!result.success);
    assert.deepEqual(
      Object.keys(result.errors).sort(),
      ["dni", "emails", "firstName", "lastName", "phones", "type"],
    );
  });
});

describe("nombres y apellidos", () => {
  test("acepta tildes, ü y ñ", () => {
    for (const name of ["José", "Ángela", "Agüero", "Peña", "ÑAHUI"]) {
      accept({ firstName: name, lastName: name });
    }
  });

  test("acepta una tilde escrita como carácter aparte", () => {
    assert.equal(accept({ firstName: "José" }).firstName, "José");
  });

  test("acepta el apóstrofo entre letras", () => {
    for (const name of ["D'Angelo", "O'Connor", "Juan D'Angelo", "N'Dri O'Neill"]) {
      accept({ lastName: name });
    }
  });

  test("guarda el apóstrofo tipográfico (’) como '", () => {
    assert.equal(accept({ lastName: "D’Angelo" }).lastName, "D'Angelo");
  });

  test("rechaza el apóstrofo al inicio o al final", () => {
    for (const name of ["'Angelo", "Angelo'", "’Angelo", "Angelo’"]) {
      reject({ lastName: name }, "lastName");
    }
  });

  test("rechaza el apóstrofo repetido", () => {
    for (const name of ["D''Angelo", "D’'Angelo", "D’’Angelo"]) {
      reject({ lastName: name }, "lastName");
    }
  });

  test("rechaza el apóstrofo junto a un espacio", () => {
    for (const name of ["D' Angelo", "D 'Angelo", "Juan ' Perez"]) {
      reject({ lastName: name }, "lastName");
    }
  });

  test("rechaza el guion", () => {
    reject({ firstName: "Ana-María" }, "firstName");
    reject({ lastName: "Pérez-Gómez" }, "lastName");
  });

  test("rechaza números y símbolos", () => {
    for (const name of ["Juan2", "Ana.", "Luis_", "@na", "D´Angelo"]) {
      reject({ firstName: name }, "firstName");
    }
  });

  test("reduce varios espacios a uno y quita los de los extremos", () => {
    const data = accept({ firstName: "  María    José  ", lastName: "De \t  la   Cruz" });
    assert.equal(data.firstName, "María José");
    assert.equal(data.lastName, "De la Cruz");
  });

  test("rechaza vacío o solo espacios", () => {
    reject({ firstName: "" }, "firstName");
    reject({ lastName: "   " }, "lastName");
  });

  test("admite hasta 100 caracteres", () => {
    accept({ firstName: "a".repeat(100) });
    reject({ firstName: "a".repeat(101) }, "firstName");
  });
});

describe("DNI", () => {
  test("acepta 8 dígitos, incluso si empieza en 0", () => {
    assert.equal(accept({ dni: " 00000001 " }).dni, "00000001");
  });

  test("rechaza otra cantidad de dígitos o letras", () => {
    for (const dni of ["1234567", "123456789", "1234567a", "12 345678", ""]) {
      reject({ dni }, "dni");
    }
  });

  test("rechaza el DNI enviado como número", () => {
    reject({ dni: 12345678 }, "dni");
  });
});

describe("teléfonos", () => {
  test("quita espacios y guiones", () => {
    const data = accept({ phones: [cel("987 654-321"), fijo("01-456 7890")] });
    assert.deepEqual(data.phones.map((p) => p.number), ["987654321", "014567890"]);
  });

  test("exige al menos un celular", () => {
    reject({ phones: [] }, "phones");
    reject({ phones: [fijo("014567890")] }, "phones");
  });

  test("el celular debe tener 9 dígitos y empezar en 9", () => {
    for (const number of ["887654321", "98765432", "9876543210", "98765432a"]) {
      reject({ phones: [cel(number)] }, "phones.0.number");
    }
  });

  test("el fijo debe tener 9 dígitos y empezar en 0", () => {
    for (const number of ["145678901", "0145678", "987654321"]) {
      reject({ phones: [cel("987654321"), fijo(number)] }, "phones.1.number");
    }
  });

  test("rechaza repetidos, aunque se escriban distinto", () => {
    reject({ phones: [cel("987654321"), cel("987 654 321")] }, "phones");
  });

  test("admite hasta 5", () => {
    const list = (n: number) => Array.from({ length: n }, (_, i) => cel(`90000000${i}`));
    accept({ phones: list(5) });
    reject({ phones: list(6) }, "phones");
  });
});

describe("correos", () => {
  test("los guarda en minúsculas y sin espacios a los lados", () => {
    assert.deepEqual(accept({ emails: ["  Maria@Example.COM "] }).emails, ["maria@example.com"]);
  });

  test("exige al menos uno", () => {
    reject({ emails: [] }, "emails");
  });

  test("rechaza un formato no válido", () => {
    for (const email of ["maria", "maria@", "@example.com", "ma ria@example.com", ""]) {
      reject({ emails: [email] }, "emails.0");
    }
  });

  test("rechaza repetidos, aunque cambien las mayúsculas", () => {
    reject({ emails: ["a@example.com", "A@EXAMPLE.COM"] }, "emails");
  });

  test("admite hasta 5", () => {
    const list = (n: number) => Array.from({ length: n }, (_, i) => `a${i}@example.com`);
    accept({ emails: list(5) });
    reject({ emails: list(6) }, "emails");
  });
});

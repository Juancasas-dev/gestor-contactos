// Reglas de validación de un contacto. El servidor es la única fuente de verdad.
import { z } from "zod";

const MAX_NAME_LENGTH = 100;
const MAX_ITEMS = 5; // teléfonos o correos por contacto

// ---------- Nombres y apellidos ----------

// Una palabra: letras y, solo ENTRE letras, un apóstrofo (D'Angelo).
// \p{L} es cualquier letra, incluidas á, é, ü y ñ.
const WORD = "\\p{L}+(?:'\\p{L}+)*";
// Una o más palabras separadas por un solo espacio.
const NAME_PATTERN = new RegExp(`^${WORD}(?: ${WORD})*$`, "u");

// Deja el texto en su forma final antes de revisarlo (y así se guarda).
function normalizeName(value: string): string {
  return value
    .normalize("NFC") // "e" + tilde por separado -> "é" en un solo carácter
    .replaceAll("’", "'") // apóstrofo tipográfico -> apóstrofo simple
    .trim()
    .replace(/\s+/g, " "); // varios espacios seguidos -> uno
}

function nameField(label: string) {
  return z
    .string(`Escribe ${label}`)
    .overwrite(normalizeName)
    .min(1, `Escribe ${label}`)
    .max(MAX_NAME_LENGTH, `Máximo ${MAX_NAME_LENGTH} caracteres`)
    .regex(NAME_PATTERN, "Usa solo letras, espacios y apóstrofo entre letras");
}

// ---------- DNI ----------

const dniField = z
  .string("Escribe el DNI")
  .trim()
  .regex(/^\d{8}$/, "El DNI debe tener 8 dígitos");

// ---------- Teléfonos ----------

const PHONE_RULES = {
  CELULAR: { pattern: /^9\d{8}$/, message: "El celular debe tener 9 dígitos y empezar en 9" },
  FIJO: { pattern: /^0\d{8}$/, message: "El fijo debe tener 9 dígitos y empezar en 0" },
};

const phoneSchema = z
  .object(
    {
      type: z.enum(["CELULAR", "FIJO"], "El tipo debe ser CELULAR o FIJO"),
      number: z
        .string("Escribe el número")
        .overwrite((value) => value.replace(/[\s-]/g, "")), // quita espacios y guiones
    },
    "Teléfono no válido",
  )
  // La regla del número depende del tipo.
  .superRefine((phone, ctx) => {
    const rule = PHONE_RULES[phone.type];
    if (!rule.pattern.test(phone.number)) {
      ctx.addIssue({ code: "custom", path: ["number"], message: rule.message });
    }
  });

const phonesField = z
  .array(phoneSchema, "Agrega al menos un celular")
  .max(MAX_ITEMS, `Máximo ${MAX_ITEMS} teléfonos`)
  .refine((phones) => phones.some((p) => p.type === "CELULAR"), "Agrega al menos un celular")
  .refine((phones) => !hasRepeated(phones.map((p) => p.number)), "Hay teléfonos repetidos");

// ---------- Correos ----------

const emailField = z
  .string("Correo no válido")
  .trim()
  .toLowerCase()
  .pipe(z.email("Correo no válido"));

const emailsField = z
  .array(emailField, "Agrega al menos un correo")
  .min(1, "Agrega al menos un correo")
  .max(MAX_ITEMS, `Máximo ${MAX_ITEMS} correos`)
  .refine((emails) => !hasRepeated(emails), "Hay correos repetidos");

function hasRepeated(values: string[]): boolean {
  // Un Set descarta los repetidos: si queda más chico, había alguno.
  return new Set(values).size !== values.length;
}

// ---------- Contacto ----------

// Los campos que no estén aquí se descartan (p. ej. createdById enviado a mano).
export const contactSchema = z.object(
  {
    type: z.enum(["CLIENTE", "PROVEEDOR"], "Elige cliente o proveedor"),
    firstName: nameField("los nombres"),
    lastName: nameField("los apellidos"),
    dni: dniField,
    phones: phonesField,
    emails: emailsField,
  },
  "Datos del contacto no válidos",
);

export type ContactInput = z.infer<typeof contactSchema>;

// Devuelve los datos ya normalizados, o un mensaje por cada campo con error:
// { "dni": "El DNI debe tener 8 dígitos", "emails.0": "Correo no válido" }
export function validateContact(input: unknown) {
  const result = contactSchema.safeParse(input);
  if (result.success) return { success: true as const, data: result.data };

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join(".");
    errors[field] ??= issue.message; // solo el primer error de cada campo
  }
  return { success: false as const, errors };
}

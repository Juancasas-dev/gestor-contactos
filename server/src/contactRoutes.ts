// Rutas de contactos: /api/contacts. Todas requieren sesión.
import { Router, type Request, type Response } from "express";
import { validateContact, type ContactInput } from "./contactSchema.js";
import { prisma } from "./db.js";
import { findDuplicates } from "./duplicates.js";
import { Prisma } from "./generated/prisma/client.js";
import { deletePhoto, detectImageType, receivePhoto, savePhoto } from "./photo.js";
import { requireAuth } from "./requireAuth.js";
import { normalizeText, searchFilter } from "./search.js";

export const contactRouter = Router();

// Se aplica antes que todo: sin sesión ni siquiera se recibe la foto.
contactRouter.use(requireAuth);

// ---------- Ayudantes ----------

// Qué datos relacionados traer junto con cada contacto.
const include = {
  phones: { select: { type: true, number: true }, orderBy: { id: "asc" } },
  emails: { select: { address: true }, orderBy: { id: "asc" } },
  // Solo el correo del usuario: nunca el hash de su contraseña.
  createdBy: { select: { email: true } },
  updatedBy: { select: { email: true } },
  deletedBy: { select: { email: true } },
} satisfies Prisma.ContactInclude;

type ContactRow = Prisma.ContactGetPayload<{ include: typeof include }>;

// La forma en que un contacto sale por la API.
function toResponse(contact: ContactRow) {
  return {
    id: contact.id,
    type: contact.type,
    firstName: contact.firstName,
    lastName: contact.lastName,
    dni: contact.dni,
    photoUrl: `/api/photos/${contact.photoFile}`,
    phones: contact.phones,
    emails: contact.emails.map((e) => e.address),
    createdBy: contact.createdBy.email,
    createdAt: contact.createdAt,
    updatedBy: contact.updatedBy.email,
    updatedAt: contact.updatedAt,
    deletedBy: contact.deletedBy?.email ?? null,
    deletedAt: contact.deletedAt,
  };
}

// Las columnas propias del contacto, a partir de datos ya validados.
function contactColumns(data: ContactInput) {
  return {
    type: data.type,
    firstName: data.firstName,
    lastName: data.lastName,
    searchName: normalizeText(`${data.firstName} ${data.lastName}`),
    dni: data.dni,
  };
}

// El :id de la dirección. 0 si no es un número válido (nunca existe).
function readId(req: Request): number {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 && id <= 2_147_483_647 ? id : 0;
}

function notFound(res: Response) {
  res.status(404).json({ error: "Contacto no encontrado" });
}

// Lee y revisa el formulario: el campo "data" (JSON) y el archivo "photo".
function readForm(req: Request, photoRequired: boolean) {
  let body: unknown = null;
  try {
    body = JSON.parse(req.body?.data);
  } catch {
    // body queda en null y la validación lo rechaza
  }

  const result = validateContact(body);
  const errors: Record<string, string> = result.success ? {} : { ...result.errors };

  if (req.file) {
    if (!detectImageType(req.file.buffer)) errors.photo = "La foto debe ser JPG, PNG o WEBP";
  } else if (photoRequired) {
    errors.photo = "La foto es obligatoria";
  }

  if (!result.success || errors.photo) return { success: false as const, errors };
  return { success: true as const, data: result.data };
}

// P2002 es el código de Prisma para "se violó un índice único".
function isUniqueError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

// Respuesta 409 cuando la base rechazó un duplicado que la revisión previa no vio
// (dos peticiones al mismo tiempo).
async function sendConflict(res: Response, data: ContactInput, ownId?: number) {
  const duplicates = await findDuplicates(data, ownId);
  res.status(409).json(duplicates ?? { errors: { dni: "Ya existe un contacto con esos datos" } });
}

// Lista contactos activos o eliminados, con búsqueda y filtro por tipo.
async function listContacts(req: Request, res: Response, deleted: boolean) {
  const { search, type } = req.query;
  const contacts = await prisma.contact.findMany({
    where: {
      deletedAt: deleted ? { not: null } : null,
      type: type === "CLIENTE" || type === "PROVEEDOR" ? type : undefined,
      ...(typeof search === "string" ? searchFilter(search) : {}),
    },
    include,
    orderBy: deleted ? { deletedAt: "desc" } : [{ lastName: "asc" }, { firstName: "asc" }],
  });
  res.json({ contacts: contacts.map(toResponse) });
}

// ---------- Rutas ----------

contactRouter.get("/", (req, res) => listContacts(req, res, false));

// Debe ir antes de "/:id", o "deleted" se tomaría como un id.
contactRouter.get("/deleted", (req, res) => listContacts(req, res, true));

contactRouter.get("/:id", async (req, res) => {
  const contact = await prisma.contact.findFirst({
    where: { id: readId(req), deletedAt: null },
    include,
  });
  if (!contact) return notFound(res);
  res.json({ contact: toResponse(contact) });
});

// Crear
contactRouter.post("/", receivePhoto, async (req, res) => {
  const form = readForm(req, true);
  if (!form.success) {
    res.status(400).json({ errors: form.errors });
    return;
  }

  const duplicates = await findDuplicates(form.data);
  if (duplicates) {
    res.status(409).json(duplicates);
    return;
  }

  // readForm ya comprobó que hay foto y que es una imagen.
  const photoFile = (await savePhoto(req.file!.buffer))!;
  const userId: number = res.locals.user.id; // sale de la sesión

  try {
    const contact = await prisma.contact.create({
      data: {
        ...contactColumns(form.data),
        photoFile,
        createdById: userId,
        updatedById: userId,
        phones: { create: form.data.phones },
        emails: { create: form.data.emails.map((address) => ({ address })) },
      },
      include,
    });
    res.status(201).json({ contact: toResponse(contact) });
  } catch (error) {
    await deletePhoto(photoFile); // no dejar una foto sin contacto
    if (isUniqueError(error)) return sendConflict(res, form.data);
    throw error;
  }
});

// Editar
contactRouter.put("/:id", receivePhoto, async (req, res) => {
  const id = readId(req);
  const current = await prisma.contact.findFirst({ where: { id, deletedAt: null } });
  if (!current) return notFound(res);

  const form = readForm(req, false);
  if (!form.success) {
    res.status(400).json({ errors: form.errors });
    return;
  }

  const duplicates = await findDuplicates(form.data, id);
  if (duplicates) {
    res.status(409).json(duplicates);
    return;
  }

  const newPhoto = req.file ? (await savePhoto(req.file.buffer))! : null;

  try {
    const contact = await prisma.contact.update({
      where: { id, deletedAt: null },
      data: {
        ...contactColumns(form.data),
        photoFile: newPhoto ?? current.photoFile,
        updatedById: res.locals.user.id,
        // Se reemplazan las listas completas. Prisma lo hace en una transacción:
        // si algo falla, no se borra nada.
        phones: { deleteMany: {}, create: form.data.phones },
        emails: { deleteMany: {}, create: form.data.emails.map((address) => ({ address })) },
      },
      include,
    });
    // La foto anterior se borra solo cuando el cambio ya se guardó.
    if (newPhoto) await deletePhoto(current.photoFile);
    res.json({ contact: toResponse(contact) });
  } catch (error) {
    if (newPhoto) await deletePhoto(newPhoto);
    if (isUniqueError(error)) return sendConflict(res, form.data, id);
    throw error;
  }
});

// Eliminar (borrado lógico): solo se marca. No se borra la fila ni la foto.
contactRouter.delete("/:id", async (req, res) => {
  const current = await prisma.contact.findFirst({ where: { id: readId(req), deletedAt: null } });
  if (!current) return notFound(res);

  await prisma.contact.update({
    where: { id: current.id },
    data: {
      deletedAt: new Date(),
      deletedById: res.locals.user.id,
      updatedAt: current.updatedAt, // eliminar no cuenta como modificar los datos
    },
  });
  res.status(204).end();
});

// Restaurar un eliminado
contactRouter.post("/:id/restore", async (req, res) => {
  const current = await prisma.contact.findFirst({
    where: { id: readId(req), deletedAt: { not: null } },
  });
  if (!current) return notFound(res);

  const contact = await prisma.contact.update({
    where: { id: current.id },
    data: { deletedAt: null, deletedById: null, updatedAt: current.updatedAt },
    include,
  });
  res.json({ contact: toResponse(contact) });
});

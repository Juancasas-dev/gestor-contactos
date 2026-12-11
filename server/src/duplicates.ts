// Revisa si el DNI, un celular o un correo ya pertenecen a otro contacto,
// para responder con un mensaje claro. La base de datos lo garantiza de todos
// modos con sus índices únicos.
import type { ContactInput } from "./contactSchema.js";
import { prisma } from "./db.js";

// `ownId` es el contacto que se está editando: sus propios datos no cuentan.
export async function findDuplicates(data: ContactInput, ownId?: number) {
  const errors: Record<string, string> = {};
  const deletedContactIds = new Set<number>(); // los que se podrían restaurar
  const otherContact = ownId ? { not: ownId } : undefined;
  const owner = { select: { id: true, deletedAt: true } };

  function report(field: string, label: string, contact: { id: number; deletedAt: Date | null }) {
    if (contact.deletedAt) {
      errors[field] = `${label} pertenece a un contacto eliminado que se puede restaurar`;
      deletedContactIds.add(contact.id);
    } else {
      errors[field] = `${label} ya pertenece a otro contacto`;
    }
  }

  const sameDni = await prisma.contact.findFirst({
    where: { dni: data.dni, id: otherContact },
    ...owner,
  });
  if (sameDni) report("dni", "Este DNI", sameDni);

  for (const [i, phone] of data.phones.entries()) {
    if (phone.type !== "CELULAR") continue; // el fijo sí puede compartirse
    const found = await prisma.phone.findFirst({
      where: { number: phone.number, type: "CELULAR", contactId: otherContact },
      select: { contact: owner },
    });
    if (found) report(`phones.${i}.number`, "Este celular", found.contact);
  }

  for (const [i, address] of data.emails.entries()) {
    const found = await prisma.email.findFirst({
      where: { address, contactId: otherContact },
      select: { contact: owner },
    });
    if (found) report(`emails.${i}`, "Este correo", found.contact);
  }

  if (Object.keys(errors).length === 0) return null;
  return { errors, deletedContactIds: [...deletedContactIds] };
}

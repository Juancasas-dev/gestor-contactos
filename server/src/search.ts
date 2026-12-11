// Búsqueda de contactos.
import type { Prisma } from "./generated/prisma/client.js";

// Minúsculas y sin tildes: "José Muñoz" -> "jose munoz".
// NFD separa cada letra de su tilde, y \p{M} borra las tildes sueltas.
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replaceAll("’", "'").toLowerCase();
}

// Para la base, % significa "cualquier texto" y _ "cualquier letra". Con una
// barra \ delante los busca como símbolos normales.
function escapeWildcards(word: string): string {
  return word.replace(/[\\%_]/g, "\\$&");
}

// Arma el filtro de Prisma. Cada palabra debe aparecer en algún campo:
// "maria 9876" encuentra a María cuyo teléfono contiene 9876.
export function searchFilter(search: string): Prisma.ContactWhereInput {
  const words = normalizeText(search.slice(0, 100))
    .split(/\s+/)
    .filter(Boolean)
    .map(escapeWildcards);

  return {
    AND: words.map((word) => ({
      OR: [
        { searchName: { contains: word } },
        { dni: { contains: word } },
        { phones: { some: { number: { contains: word } } } },
        { emails: { some: { address: { contains: word } } } },
      ],
    })),
  };
}

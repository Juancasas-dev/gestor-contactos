// "2026-12-10T18:16:14Z" -> "10 dic 2026, 1:16 p. m." (en la hora local)
export function formatDate(date: string): string {
  return new Date(date).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
}

// La etiqueta "Cliente" o "Proveedor".
import type { ContactType } from "../types";

export function TypeBadge({ type }: { type: ContactType }) {
  const colors =
    type === "CLIENTE" ? "bg-primary-soft text-primary-strong" : "bg-gray-100 text-gray-700";

  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${colors}`}>
      {type === "CLIENTE" ? "Cliente" : "Proveedor"}
    </span>
  );
}

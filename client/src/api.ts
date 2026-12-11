// Único lugar desde donde se habla con el servidor.
// La cookie de sesión viaja sola porque la página y la API comparten dirección.

export class ApiError extends Error {
  status: number;
  // Errores por campo, p. ej. { dni: "El DNI debe tener 8 dígitos" }
  fieldErrors: Record<string, string>;

  // Contactos eliminados que ocupan esos datos y se pueden restaurar.
  deletedContactIds: number[];

  constructor(
    status: number,
    message: string,
    fieldErrors: Record<string, string> = {},
    deletedContactIds: number[] = [],
  ) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.deletedContactIds = deletedContactIds;
  }
}

// Ejemplo: api<{ user: User }>("/auth/me")
export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor");
  }

  // 204: salió bien y no hay nada que leer.
  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    // El servidor manda "error" (un mensaje) o "errors" (uno por campo).
    const fallback = body?.errors
      ? "Revisa los datos marcados"
      : "Ocurrió un error. Inténtalo de nuevo";
    const message = body?.error ?? fallback;
    throw new ApiError(response.status, message, body?.errors, body?.deletedContactIds);
  }
  return body as T;
}

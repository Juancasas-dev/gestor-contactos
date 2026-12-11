// Único lugar desde donde se habla con el servidor.
// La cookie de sesión viaja sola porque la página y la API comparten dirección.

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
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
  // El servidor manda sus mensajes de error en el campo "error".
  if (!response.ok) {
    throw new ApiError(response.status, body?.error ?? "Ocurrió un error. Inténtalo de nuevo");
  }
  return body as T;
}

import { useState, type FormEvent } from "react";
import { useAuth } from "../auth";

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2 focus:border-primary focus:outline-2 focus:outline-primary-soft";

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); // evita que el navegador recargue la página
    setError("");
    setSending(true);
    try {
      await login(email, password);
      // Al cambiar el usuario, App lleva a la lista de contactos.
    } catch (e) {
      // Muestra el mensaje del servidor, p. ej. "Ingresa tu correo".
      setError((e as Error).message);
      setSending(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form
        onSubmit={handleSubmit}
        noValidate // sin los globos del navegador: los avisos vienen del servidor
        className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-white p-8 shadow-sm"
      >
        <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary font-bold text-white">
          GC
        </div>
        <h1 className="text-center text-xl font-bold">Gestor de contactos</h1>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Correo</span>
          <input
            type="email"
            autoComplete="username"
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={sending}
          className="w-full cursor-pointer rounded-lg bg-primary py-2 font-semibold text-white hover:bg-primary-strong disabled:cursor-wait disabled:opacity-60"
        >
          {sending ? "Ingresando…" : "Ingresar"}
        </button>
      </form>
    </main>
  );
}

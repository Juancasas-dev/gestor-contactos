import { useEffect, useState } from "react";

export function App() {
  // Texto que se muestra en pantalla; cambia cuando responde la API.
  const [estado, setEstado] = useState("Consultando…");

  // Se ejecuta al mostrar el componente: pregunta a Express si está vivo.
  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data: { status: string }) => setEstado(data.status))
      .catch(() => setEstado("sin conexión"));
  }, []);

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-2xl font-bold">Gestor de contactos</h1>
      <p className="mt-4 text-gray-600">Estado de la API: {estado}</p>
    </main>
  );
}
